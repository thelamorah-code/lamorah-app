/**
 * AI IMAGE ENHANCEMENT SERVICE — REAL PIPELINE
 * ─────────────────────────────────────────────────────────────────
 *
 * No mock. No silent fallback. If an API call fails, it throws.
 *
 * Pipeline for all modes except original_only:
 *   Step 1 (cleaning)           — Clipdrop remove-text
 *                                  Strips phone numbers, price tags,
 *                                  watermarks, WhatsApp/Snapchat stickers,
 *                                  seller logos, Arabic/English text overlays.
 *   Step 2 (background_removal) — Clipdrop remove-background
 *                                  Leaves abaya on transparent/white background.
 *                                  If this step fails, cleaned-text result is used.
 *   Upload                      — Result stored in Cloudinary ai_enhanced/
 *
 * original_only — returns original URL unchanged. No processing.
 *
 * Future modes (faceless_model_lifestyle, luxury_flatlay, mannequin_ecommerce):
 *   Currently run the same Clipdrop cleanup pipeline.
 *   Lifestyle/flatlay/mannequin generation hooks are reserved for when
 *   Replicate image generation is connected.
 *
 * Requires:
 *   CLIPDROP_API_KEY — add credits at clipdrop.co (~$0.01–0.02/image)
 */

import FormData from 'form-data';
import fetch from 'node-fetch';
import { v4 as uuidv4 } from 'uuid';
import { storageService } from './storageService';

export type EnhancementMode =
  | 'clean_product_image'
  | 'faceless_model_lifestyle'
  | 'luxury_flatlay'
  | 'mannequin_ecommerce'
  | 'original_only';

export interface ModeDefinition {
  id: EnhancementMode;
  label: string;
  icon: string;
  description: string;
  aiCapability: string;
  aiStatus: 'live' | 'partial' | 'not_needed';
  realAiPrompt: string;
  realAiNegativePrompt: string;
}

export const ENHANCEMENT_MODES: ModeDefinition[] = [
  {
    id: 'clean_product_image',
    label: 'Clean Product Image',
    icon: '✨',
    description: 'Remove overlays, text, price tags, and phone numbers. Clean white background.',
    aiCapability: 'Clipdrop: remove-text + remove-background. Requires credits at clipdrop.co.',
    aiStatus: 'live',
    realAiPrompt: '',
    realAiNegativePrompt: '',
  },
  {
    id: 'faceless_model_lifestyle',
    label: 'Faceless Model – Lifestyle',
    icon: '🌿',
    description: 'Clean overlays + background now. Lifestyle generation connects when Replicate image gen is wired.',
    aiCapability: 'Clipdrop cleanup now. Replicate lifestyle generation — connect REPLICATE_API_TOKEN when ready.',
    aiStatus: 'partial',
    realAiPrompt:
      'A modest Gulf/UAE woman wearing this exact abaya, photographed from shoulders down — no face shown. ' +
      'Setting: elegant coffee gathering, luxury majlis, upscale mall. No exposed skin. Gulf luxury aesthetic.',
    realAiNegativePrompt: 'face, exposed skin, text, watermark, price, phone number, low quality',
  },
  {
    id: 'luxury_flatlay',
    label: 'Luxury Flat Lay',
    icon: '🖼️',
    description: 'Clean overlays + background now. Flatlay generation connects when Replicate image gen is wired.',
    aiCapability: 'Clipdrop cleanup now. Replicate flatlay generation — connect when ready.',
    aiStatus: 'partial',
    realAiPrompt:
      'Professional luxury flat lay photography, top-down view. Abaya on elegant marble or gold-toned fabric. ' +
      'Optional props: oud holder, rose petals, gold accessories. Gulf luxury aesthetic.',
    realAiNegativePrompt: 'person, face, text, watermark, price, phone number, low quality',
  },
  {
    id: 'mannequin_ecommerce',
    label: 'Mannequin – Ecommerce',
    icon: '🪆',
    description: 'Clean overlays + background now. Ghost mannequin connects when Replicate is wired.',
    aiCapability: 'Clipdrop cleanup now. Replicate ghost mannequin — connect when ready.',
    aiStatus: 'partial',
    realAiPrompt:
      'Professional ecommerce photography on white/invisible mannequin. Pure white background. Full-length view.',
    realAiNegativePrompt: 'face, model, text, watermark, price, phone number, low quality',
  },
  {
    id: 'original_only',
    label: 'Original Only – No AI',
    icon: '🔒',
    description: 'Skip all AI processing. Publish the original uploaded image after review.',
    aiCapability: 'No AI processing. Embedding and duplicate check still run.',
    aiStatus: 'not_needed',
    realAiPrompt: '',
    realAiNegativePrompt: '',
  },
];

export function getModeDefinition(mode: EnhancementMode): ModeDefinition {
  return ENHANCEMENT_MODES.find(m => m.id === mode) ?? ENHANCEMENT_MODES[0];
}

// ─────────────────────────────────────────────────────────────────
//  CLIPDROP API FUNCTIONS
// ─────────────────────────────────────────────────────────────────

/**
 * Remove text overlays — phone numbers, prices, stickers, watermarks,
 * Arabic/English text, WhatsApp/Snapchat icons, seller logos.
 */
export async function clipdropRemoveText(imageBuffer: Buffer): Promise<Buffer> {
  const apiKey = process.env.CLIPDROP_API_KEY;
  if (!apiKey) throw new Error('CLIPDROP_API_KEY is not configured');

  const form = new FormData();
  form.append('image_file', imageBuffer, { filename: 'image.jpg', contentType: 'image/jpeg' });

  const res = await (fetch as any)('https://clipdrop-api.co/remove-text/v1', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, ...form.getHeaders() },
    body: form,
  });

  if (!res.ok) {
    const msg = await res.text();
    if (res.status === 402) {
      throw new Error(
        `Clipdrop credits required for text removal. ` +
        `Add credits at https://clipdrop.co/apis then retry. (HTTP 402)`,
      );
    }
    throw new Error(`Clipdrop remove-text ${res.status}: ${msg.slice(0, 300)}`);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  console.log(`[ai-enhance] Text removed ✓  (${Math.round(buf.length / 1024)} KB)`);
  return buf;
}

/**
 * Remove or replace background — leaves abaya on transparent/white background.
 * Optional step: if this fails, the text-cleaned image is used instead.
 */
export async function clipdropRemoveBackground(imageBuffer: Buffer): Promise<Buffer> {
  const apiKey = process.env.CLIPDROP_API_KEY;
  if (!apiKey) throw new Error('CLIPDROP_API_KEY is not configured');

  const form = new FormData();
  form.append('image_file', imageBuffer, { filename: 'image.jpg', contentType: 'image/jpeg' });

  const res = await (fetch as any)('https://clipdrop-api.co/remove-background/v1', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, ...form.getHeaders() },
    body: form,
  });

  if (!res.ok) {
    const msg = await res.text();
    if (res.status === 402) {
      throw new Error(
        `Clipdrop credits required for background removal. ` +
        `Add credits at https://clipdrop.co/apis (HTTP 402)`,
      );
    }
    throw new Error(`Clipdrop remove-background ${res.status}: ${msg.slice(0, 300)}`);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  console.log(`[ai-enhance] Background removed ✓  (${Math.round(buf.length / 1024)} KB)`);
  return buf;
}

// ─────────────────────────────────────────────────────────────────
//  MAIN SERVICE
// ─────────────────────────────────────────────────────────────────

export const aiImageEnhanceService = {
  /**
   * Enhance an abaya image for the given mode.
   *
   * @param originalPublicUrl  Cloudinary URL or /uploads/ local path
   * @param mode               Enhancement mode
   * @param onStepChange       Optional async callback — called before each step
   *                           so the route can persist the current status to DB
   * @returns                  URL of the enhanced image (Cloudinary or local)
   */
  async enhanceImage(
    originalPublicUrl: string,
    mode: EnhancementMode = 'clean_product_image',
    onStepChange?: (step: 'cleaning' | 'background_removal') => Promise<void>,
  ): Promise<string> {

    if (mode === 'original_only') {
      console.log('[ai-enhance] original_only — skipping enhancement');
      return originalPublicUrl;
    }

    console.log(`[ai-enhance] Starting pipeline: mode=${mode}`);
    const startMs = Date.now();

    // ── Step 1: Load image + remove text overlays ─────────────────
    if (onStepChange) await onStepChange('cleaning');
    const imageBuffer = await storageService.readLocalFile(originalPublicUrl);
    console.log(`[ai-enhance] Image loaded (${Math.round(imageBuffer.length / 1024)} KB)`);

    const textRemovedBuffer = await clipdropRemoveText(imageBuffer);

    // ── Step 2: Remove background ─────────────────────────────────
    if (onStepChange) await onStepChange('background_removal');
    let finalBuffer: Buffer;
    try {
      finalBuffer = await clipdropRemoveBackground(textRemovedBuffer);
    } catch (bgErr: any) {
      // Background removal is optional — use text-cleaned result if it fails
      console.warn(`[ai-enhance] Background removal skipped (${bgErr.message}) — using text-cleaned image`);
      finalBuffer = textRemovedBuffer;
    }

    // ── Step 3: Upload result to Cloudinary ai_enhanced/ ──────────
    const filename = `ai_${mode}_${uuidv4()}.png`;
    const aiUrl = await storageService.uploadBufferToCloud(finalBuffer, filename, 'ai_enhanced');

    console.log(`[ai-enhance] Done ✓  (${Date.now() - startMs}ms) → ${aiUrl.slice(0, 60)}...`);
    return aiUrl;
  },
};
