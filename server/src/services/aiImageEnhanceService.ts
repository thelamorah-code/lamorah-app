import { v4 as uuidv4 } from 'uuid';
import { storageService } from './storageService';

// ─────────────────────────────────────────────────────────────────
//  ENHANCEMENT MODES
//  Each mode defines a distinct presentation style for the abaya.
//  Admin selects the desired mode per draft before running AI.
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
    description: 'Remove overlays, text, and price tags. Clean or pure-white background. Keep the abaya as-is.',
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
    description:
      'Present the abaya on a modest faceless model in an elegant Gulf/UAE lifestyle setting. ' +
      'No face shown. Graceful, private, culturally respectful.',
    realAiPrompt:
      'A modest Gulf/UAE woman wearing this exact abaya, photographed from the shoulders down — no face shown. ' +
      'Setting options: elegant coffee gathering, perfume/oud display, luxury majlis, upscale mall corridor, ' +
      'family gathering, evening occasion, quiet outdoor UAE setting, or luxury hotel lobby. ' +
      'Graceful pose, relaxed and natural. Modest styling, no exposed skin. ' +
      'Preserve the exact abaya color, cut, sleeves, embroidery, fabric, and length from the original image. ' +
      'Gulf luxury aesthetic: calm, feminine, premium, culturally respectful. ' +
      'Soft natural or warm studio lighting. High-end fashion photography.',
    realAiNegativePrompt:
      'face, exposed skin, revealing pose, inappropriate clothing, western fashion pose, aggressive lighting, ' +
      'text, watermark, price, phone number, low quality, blurry, cluttered background',
  },
  {
    id: 'luxury_flatlay',
    label: 'Luxury Flat Lay',
    icon: '🖼️',
    description:
      'Artistic top-down flat lay. Abaya arranged elegantly on a luxury surface with UAE lifestyle props.',
    realAiPrompt:
      'Professional luxury flat lay photography of this abaya, top-down view. ' +
      'Abaya neatly arranged on an elegant marble, gold-toned fabric, or light neutral surface. ' +
      'Optional lifestyle props: oud/incense holder, rose petals, gold accessories, luxury perfume bottle. ' +
      'Keep the abaya design, color, embroidery, and fabric identical to the original. ' +
      'Gulf luxury aesthetic: warm, premium, editorial. Clean composition, soft shadows.',
    realAiNegativePrompt:
      'person, face, model, text, watermark, price, phone number, cluttered, low quality, blurry, harsh shadows',
  },
  {
    id: 'mannequin_ecommerce',
    label: 'Mannequin – Ecommerce',
    icon: '🪆',
    description:
      'Classic ecommerce style — abaya on a neutral invisible or white mannequin. ' +
      'Pure white or very light background. Shows full garment structure clearly.',
    realAiPrompt:
      'Professional ecommerce fashion photography of this abaya on a white or invisible mannequin. ' +
      'Pure white or very light grey background. Front-facing, full-length garment view. ' +
      'Preserve the exact abaya color, cut, sleeves, embroidery, fabric texture, and length. ' +
      'Clean studio lighting, no shadows. Standard high-end ecommerce catalogue style.',
    realAiNegativePrompt:
      'person, face, model, text, watermark, price, phone number, colored background, harsh shadows, low quality, blurry',
  },
  {
    id: 'original_only',
    label: 'Original Only – No Enhancement',
    icon: '🔒',
    description:
      'Skip AI image enhancement entirely. Publish the original uploaded image as-is after admin review.',
    realAiPrompt: '',
    realAiNegativePrompt: '',
  },
];

export function getModeDefinition(mode: EnhancementMode): ModeDefinition {
  return ENHANCEMENT_MODES.find(m => m.id === mode) ?? ENHANCEMENT_MODES[0];
}

// ─────────────────────────────────────────────────────────────────
//  SERVICE
// ─────────────────────────────────────────────────────────────────

export const aiImageEnhanceService = {
  /**
   * Enhances an abaya image according to the selected mode.
   *
   * CURRENT: Mock mode — copies the original image as a placeholder regardless of mode.
   *
   * FUTURE: When connecting real AI, replace the mock block below with a call to
   * Replicate or OpenAI using `getModeDefinition(mode).realAiPrompt` and
   * `getModeDefinition(mode).realAiNegativePrompt`.
   *
   * The `original_only` mode skips enhancement entirely and returns the original URL unchanged.
   *
   * All modes must:
   *   - Preserve abaya design, color, cut, sleeves, embroidery, fabric, and length exactly
   *   - Remove phone numbers, price overlays, seller text, watermarks, and stickers
   *   - Produce a result consistent with THE LAMORAH luxury Gulf aesthetic
   *   - Produce a result that admin can review and approve before publishing
   *
   * Example real Replicate call (future):
   *   const { ReplicateClient } = await import('replicate');
   *   const replicate = new ReplicateClient({ auth: process.env.REPLICATE_API_TOKEN });
   *   const modeDef = getModeDefinition(mode);
   *   const output = await replicate.run("stability-ai/sdxl-inpainting", {
   *     input: {
   *       image: imageBase64,
   *       prompt: modeDef.realAiPrompt,
   *       negative_prompt: modeDef.realAiNegativePrompt,
   *       strength: mode === 'clean_product_image' ? 0.30 : 0.55,
   *     }
   *   });
   *   return await storageService.downloadAndSave(output[0], `ai_${uuidv4()}.jpg`);
   */
  async enhanceImage(
    originalPublicUrl: string,
    mode: EnhancementMode = 'clean_product_image',
  ): Promise<string> {
    // original_only: skip enhancement, return original path unchanged
    if (mode === 'original_only') {
      return originalPublicUrl;
    }

    // --- MOCK MODE START ---
    // Simulates processing delay (longer for lifestyle modes)
    const delay = mode === 'faceless_model_lifestyle' || mode === 'luxury_flatlay' ? 1400 : 900;
    await new Promise(resolve => setTimeout(resolve, delay + Math.random() * 500));

    // Creates a copy of the original as the "enhanced" placeholder
    const ext = originalPublicUrl.split('.').pop()?.split('?')[0] || 'jpg';
    const newFilename = `ai_${mode}_${uuidv4()}.${ext}`;
    const aiUrl = await storageService.copyFile(
      storageService.getAbsolutePath(originalPublicUrl),
      newFilename,
    );

    return aiUrl;
    // --- MOCK MODE END ---
  },
};
