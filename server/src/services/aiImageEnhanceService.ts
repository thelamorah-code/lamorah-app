import FormData from 'form-data';
import fetch from 'node-fetch';
import { v4 as uuidv4 } from 'uuid';
import { storageService } from './storageService';

// ─────────────────────────────────────────────────────────────────
//  ENHANCEMENT MODES
// ─────────────────────────────────────────────────────────────────

export type EnhancementMode =
  | 'clean_product_image'
  | 'faceless_model_lifestyle'
  | 'luxury_flatlay'
  | 'mannequin_ecommerce'
  | 'original_only';

export interface ModeDefinition {
  id: EnhancementMode;
  label: string;
  description: string;
  icon: string;
  realAiPrompt: string;
  realAiNegativePrompt: string;
}

export const ENHANCEMENT_MODES: ModeDefinition[] = [
  {
    id: 'clean_product_image',
    label: 'Clean Product Image',
    icon: '✨',
    description: 'Remove overlays, text, and price tags. Clean background. Keep the abaya exactly as-is.',
    realAiPrompt:
      'Professional product photography of an abaya on a pure white background. ' +
      'Remove all text overlays, phone numbers, price tags, watermarks, and stickers. ' +
      'Keep the abaya design, color, cut, embroidery, fabric texture, and length exactly as in the original. ' +
      'Studio lighting, clean minimal background, high-end fashion ecommerce style.',
    realAiNegativePrompt:
      'text, watermark, phone number, price, logo, cluttered background, person, model, face, mannequin, low quality, blurry',
  },
  {
    id: 'faceless_model_lifestyle',
    label: 'Faceless Model – Lifestyle',
    icon: '🌿',
    description: 'Modest faceless model in an elegant Gulf/UAE lifestyle setting. No face shown.',
    realAiPrompt:
      'A modest Gulf/UAE woman wearing this exact abaya, photographed from the shoulders down — no face shown. ' +
      'Setting: elegant coffee gathering, luxury majlis, or upscale mall. ' +
      'Preserve the exact abaya color, cut, sleeves, embroidery, fabric, and length.',
    realAiNegativePrompt:
      'face, exposed skin, revealing pose, text, watermark, price, phone number, low quality, blurry',
  },
  {
    id: 'luxury_flatlay',
    label: 'Luxury Flat Lay',
    icon: '🖼️',
    description: 'Top-down flat lay on a luxury surface with UAE lifestyle props.',
    realAiPrompt:
      'Professional luxury flat lay photography, top-down view. ' +
      'Abaya neatly arranged on marble or gold-toned fabric. ' +
      'Keep abaya design, color, embroidery, and fabric identical to original.',
    realAiNegativePrompt:
      'person, face, text, watermark, price, phone number, cluttered, low quality, blurry',
  },
  {
    id: 'mannequin_ecommerce',
    label: 'Mannequin – Ecommerce',
    icon: '🪆',
    description: 'White mannequin on pure white background. Full garment clearly visible.',
    realAiPrompt:
      'Professional ecommerce fashion photography on a white or invisible mannequin. ' +
      'Pure white background. Front-facing, full-length garment view. ' +
      'Preserve the exact abaya color, cut, sleeves, embroidery, fabric texture, and length.',
    realAiNegativePrompt:
      'person, face, text, watermark, price, phone number, colored background, low quality, blurry',
  },
  {
    id: 'original_only',
    label: 'Original Only – No Enhancement',
    icon: '🔒',
    description: 'Skip AI enhancement entirely. Publish the original uploaded image after admin review.',
    realAiPrompt: '',
    realAiNegativePrompt: '',
  },
];

export function getModeDefinition(mode: EnhancementMode): ModeDefinition {
  return ENHANCEMENT_MODES.find(m => m.id === mode) ?? ENHANCEMENT_MODES[0];
}

// ─────────────────────────────────────────────────────────────────
//  Step 1: Remove text overlays, phone numbers, price tags,
//          watermarks, and stickers using Clipdrop remove-text API
// ─────────────────────────────────────────────────────────────────
async function clipdropRemoveText(imageBuffer: Buffer): Promise<Buffer> {
  const apiKey = process.env.CLIPDROP_API_KEY;
  if (!apiKey) throw new Error('CLIPDROP_API_KEY is not configured');

  const form = new FormData();
  form.append('image_file', imageBuffer, {
    filename: 'image.jpg',
    contentType: 'image/jpeg',
  });

  const response = await (fetch as any)('https://clipdrop-api.co/remove-text/v1', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      ...form.getHeaders(),
    },
    body: form,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Clipdrop remove-text error ${response.status}: ${errText.substring(0, 300)}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

// ─────────────────────────────────────────────────────────────────
//  Step 2: Remove or replace background using Clipdrop
//          remove-background API — gives clean white bg
// ─────────────────────────────────────────────────────────────────
async function clipdropRemoveBackground(imageBuffer: Buffer): Promise<Buffer> {
  const apiKey = process.env.CLIPDROP_API_KEY;
  if (!apiKey) throw new Error('CLIPDROP_API_KEY is not configured');

  const form = new FormData();
  form.append('image_file', imageBuffer, {
    filename: 'image.jpg',
    contentType: 'image/jpeg',
  });

  const response = await (fetch as any)('https://clipdrop-api.co/remove-background/v1', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      ...form.getHeaders(),
    },
    body: form,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Clipdrop remove-background error ${response.status}: ${errText.substring(0, 300)}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

// ─────────────────────────────────────────────────────────────────
//  Main service
// ─────────────────────────────────────────────────────────────────

export const aiImageEnhanceService = {
  /**
   * Enhances an abaya image according to the selected mode.
   *
   * clean_product_image  → REAL: Clipdrop Cleanup removes text/overlays,
   *                         result uploaded to Cloudinary ai_enhanced folder.
   * original_only        → Returns original path unchanged (no processing).
   * All other modes      → Mock: copies original as placeholder until real AI connected.
   *
   * All modes preserve the abaya design exactly.
   * Admin must review and approve every AI image before publishing.
   */
  async enhanceImage(
    originalPublicUrl: string,
    mode: EnhancementMode = 'clean_product_image',
  ): Promise<string> {

    // ── original_only: skip all processing ──────────────────────────
    if (mode === 'original_only') {
      return originalPublicUrl;
    }

    // ── clean_product_image: REAL two-step Clipdrop pipeline ─────────
    //   Step 1: remove-text  → strips phone numbers, prices, stickers, overlays
    //   Step 2: remove-background → gives clean white/transparent bg
    if (mode === 'clean_product_image' && process.env.CLIPDROP_API_KEY) {
      try {
        console.log(`[ai-enhance] clean_product_image pipeline starting for: ${originalPublicUrl}`);

        // 1. Read original into memory (works for both Cloudinary URLs and local paths)
        const imageBuffer = await storageService.readLocalFile(originalPublicUrl);
        console.log(`[ai-enhance] Image loaded (${Math.round(imageBuffer.length / 1024)} KB)`);

        // 2. Step 1 — Remove text overlays, phone numbers, price tags, watermarks
        console.log('[ai-enhance] Step 1: removing text overlays via Clipdrop...');
        const textRemovedBuffer = await clipdropRemoveText(imageBuffer);
        console.log(`[ai-enhance] Text removed (${Math.round(textRemovedBuffer.length / 1024)} KB)`);

        // 3. Step 2 — Remove cluttered background, leave abaya on clean/transparent bg
        console.log('[ai-enhance] Step 2: removing background via Clipdrop...');
        let finalBuffer: Buffer;
        try {
          finalBuffer = await clipdropRemoveBackground(textRemovedBuffer);
          console.log(`[ai-enhance] Background removed (${Math.round(finalBuffer.length / 1024)} KB)`);
        } catch (bgErr: any) {
          // Background removal is optional — if it fails, use text-cleaned result
          console.warn(`[ai-enhance] Background removal failed (using text-cleaned result): ${bgErr.message}`);
          finalBuffer = textRemovedBuffer;
        }

        // 4. Upload final result to Cloudinary ai_enhanced folder
        const aiUrl = await storageService.uploadBufferToCloud(
          finalBuffer,
          `ai_clean_${uuidv4()}.png`,
          'ai_enhanced',
        );

        console.log(`[ai-enhance] Done ✓ stored at: ${aiUrl}`);
        return aiUrl;

      } catch (err: any) {
        console.error(`[ai-enhance] Pipeline failed: ${err.message}`);
        throw err;
      }
    }

    // ── All other modes: mock (copies original as placeholder) ───────
    console.log(`[ai-enhance] Mock mode for ${mode} (real AI not connected for this mode yet)`);
    const delay = mode === 'faceless_model_lifestyle' || mode === 'luxury_flatlay' ? 1400 : 900;
    await new Promise(resolve => setTimeout(resolve, delay + Math.random() * 400));

    const ext = originalPublicUrl.split('.').pop()?.split('?')[0] || 'jpg';
    const newFilename = `ai_${mode}_${uuidv4()}.${ext}`;
    const aiUrl = await storageService.copyFile(
      storageService.getAbsolutePath(originalPublicUrl),
      newFilename,
    );

    return aiUrl;
  },
};
