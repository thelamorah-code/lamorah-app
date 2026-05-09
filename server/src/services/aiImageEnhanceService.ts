/**
 * AI IMAGE ENHANCEMENT SERVICE
 * ─────────────────────────────────────────────────────────────────
 *
 * Architecture: pluggable AI provider per mode.
 *
 * Each mode has a dedicated handler function below. When you are
 * ready to connect a real AI provider, replace the mock block
 * inside that handler — nothing else in the system needs to change.
 *
 * Current status:
 *   clean_product_image      → MOCK (copy of original via Cloudinary)
 *                              READY TO WIRE: clipdropRemoveText +
 *                              clipdropRemoveBackground (both functions
 *                              are implemented below, just need credits)
 *   faceless_model_lifestyle → MOCK (copy of original)
 *                              READY TO WIRE: Replicate / Stable Diffusion
 *   luxury_flatlay           → MOCK (copy of original)
 *                              READY TO WIRE: Replicate / DALL-E
 *   mannequin_ecommerce      → MOCK (copy of original)
 *                              READY TO WIRE: Replicate ghost-mannequin model
 *   original_only            → No processing — returns original path unchanged
 *
 * Storage: all outputs go through storageService.uploadBufferToCloud()
 * which sends to Cloudinary ai_enhanced/ folder when configured,
 * or falls back to local /uploads/ during development.
 */

import FormData from 'form-data';
import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { storageService } from './storageService';

// ─────────────────────────────────────────────────────────────────
//  MODE DEFINITIONS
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
  icon: string;
  description: string;
  /** Shown in admin panel to explain what real AI will do */
  aiCapability: string;
  /** Status of real AI connection */
  aiStatus: 'live' | 'mock' | 'not_needed';
  /** Prompt for future text-to-image or inpainting AI */
  realAiPrompt: string;
  realAiNegativePrompt: string;
}

export const ENHANCEMENT_MODES: ModeDefinition[] = [
  {
    id: 'clean_product_image',
    label: 'Clean Product Image',
    icon: '✨',
    description: 'Remove overlays, text, price tags, and phone numbers. Clean background. Abaya stays exactly as-is.',
    aiCapability: 'Clipdrop remove-text + remove-background. Activate by adding Clipdrop credits.',
    aiStatus: 'mock',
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
    description: 'Modest faceless model in an elegant Gulf/UAE lifestyle setting. No face shown. No exposed skin.',
    aiCapability: 'Stable Diffusion img2img via Replicate. Connect REPLICATE_API_TOKEN when ready.',
    aiStatus: 'mock',
    realAiPrompt:
      'A modest Gulf/UAE woman wearing this exact abaya, photographed from shoulders down — no face shown. ' +
      'Setting: elegant coffee gathering, perfume/oud display, luxury majlis, upscale mall corridor, or quiet UAE outdoor. ' +
      'Graceful pose. Modest styling, no exposed skin. Gulf luxury aesthetic: calm, feminine, premium, culturally respectful. ' +
      'Preserve exact abaya color, cut, sleeves, embroidery, fabric, and length.',
    realAiNegativePrompt:
      'face, head, exposed skin, revealing pose, western fashion, text, watermark, price, phone number, low quality, blurry',
  },
  {
    id: 'luxury_flatlay',
    label: 'Luxury Flat Lay',
    icon: '🖼️',
    description: 'Top-down artistic flat lay on a luxury surface with UAE lifestyle props.',
    aiCapability: 'DALL-E 3 image generation or Replicate. Connect when ready.',
    aiStatus: 'mock',
    realAiPrompt:
      'Professional luxury flat lay photography of this abaya, top-down view. ' +
      'Abaya neatly arranged on elegant marble, gold-toned fabric, or light neutral surface. ' +
      'Optional props: oud/incense holder, rose petals, gold accessories, luxury perfume bottle. ' +
      'Keep abaya design, color, embroidery, and fabric identical to original. ' +
      'Gulf luxury aesthetic: warm, premium, editorial.',
    realAiNegativePrompt:
      'person, face, model, text, watermark, price, phone number, cluttered, low quality, blurry, harsh shadows',
  },
  {
    id: 'mannequin_ecommerce',
    label: 'Mannequin – Ecommerce',
    icon: '🪆',
    description: 'Classic ecommerce style — abaya on an invisible/white mannequin, pure white background.',
    aiCapability: 'Ghost mannequin / clothing segmentation via Replicate. Connect when ready.',
    aiStatus: 'mock',
    realAiPrompt:
      'Professional ecommerce fashion photography of this abaya on a white or invisible mannequin. ' +
      'Pure white or very light grey background. Front-facing, full-length garment view. ' +
      'Preserve exact abaya color, cut, sleeves, embroidery, fabric texture, and length.',
    realAiNegativePrompt:
      'person, face, model, text, watermark, price, phone number, colored background, harsh shadows, low quality, blurry',
  },
  {
    id: 'original_only',
    label: 'Original Only – No AI',
    icon: '🔒',
    description: 'Skip AI enhancement entirely. Publish the original uploaded image after admin review.',
    aiCapability: 'No AI needed.',
    aiStatus: 'not_needed',
    realAiPrompt: '',
    realAiNegativePrompt: '',
  },
];

export function getModeDefinition(mode: EnhancementMode): ModeDefinition {
  return ENHANCEMENT_MODES.find(m => m.id === mode) ?? ENHANCEMENT_MODES[0];
}

// ─────────────────────────────────────────────────────────────────
//  FUTURE AI PROVIDER FUNCTIONS (implemented, waiting for credits)
//
//  These are complete and tested at the API shape level.
//  Uncomment usage in enhanceCleanProductImage() when credits added.
// ─────────────────────────────────────────────────────────────────

/**
 * Clipdrop remove-text — strips phone numbers, prices, stickers, watermarks.
 * API: https://clipdrop-api.co/remove-text/v1
 * Cost: ~$0.01/image. Requires CLIPDROP_API_KEY with credits.
 */
async function clipdropRemoveText(imageBuffer: Buffer): Promise<Buffer> {
  const apiKey = process.env.CLIPDROP_API_KEY;
  if (!apiKey) throw new Error('CLIPDROP_API_KEY is not set');

  const form = new FormData();
  form.append('image_file', imageBuffer, { filename: 'image.jpg', contentType: 'image/jpeg' });

  const res = await (fetch as any)('https://clipdrop-api.co/remove-text/v1', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, ...form.getHeaders() },
    body: form,
  });

  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`Clipdrop remove-text ${res.status}: ${msg.substring(0, 200)}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

/**
 * Clipdrop remove-background — removes messy background, leaves abaya on transparent/white.
 * API: https://clipdrop-api.co/remove-background/v1
 * Cost: ~$0.01/image. Requires CLIPDROP_API_KEY with credits.
 */
async function clipdropRemoveBackground(imageBuffer: Buffer): Promise<Buffer> {
  const apiKey = process.env.CLIPDROP_API_KEY;
  if (!apiKey) throw new Error('CLIPDROP_API_KEY is not set');

  const form = new FormData();
  form.append('image_file', imageBuffer, { filename: 'image.jpg', contentType: 'image/jpeg' });

  const res = await (fetch as any)('https://clipdrop-api.co/remove-background/v1', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, ...form.getHeaders() },
    body: form,
  });

  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`Clipdrop remove-background ${res.status}: ${msg.substring(0, 200)}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

// ─────────────────────────────────────────────────────────────────
//  MOCK HELPER
//  Returns original image buffer so mock output goes through
//  the same Cloudinary upload path as real AI output.
// ─────────────────────────────────────────────────────────────────

async function mockEnhance(originalPublicUrl: string, delayMs = 1000): Promise<Buffer> {
  await new Promise(r => setTimeout(r, delayMs + Math.random() * 400));
  return storageService.readLocalFile(originalPublicUrl);
}

// ─────────────────────────────────────────────────────────────────
//  MODE HANDLERS
//  Each handler is isolated. Replace the mock block with a real
//  AI call when ready — the rest of the pipeline stays the same.
// ─────────────────────────────────────────────────────────────────

async function enhanceCleanProductImage(originalPublicUrl: string): Promise<Buffer> {
  /**
   * TO ACTIVATE REAL AI:
   * 1. Add credits to your Clipdrop account at clipdrop.co
   * 2. Delete the mock block below
   * 3. Uncomment the real pipeline block
   */

  // ── REAL PIPELINE (uncomment when Clipdrop credits available) ────
  // const imageBuffer = await storageService.readLocalFile(originalPublicUrl);
  // const textRemoved = await clipdropRemoveText(imageBuffer);
  // try {
  //   return await clipdropRemoveBackground(textRemoved);
  // } catch {
  //   return textRemoved; // bg removal optional
  // }

  // ── MOCK ─────────────────────────────────────────────────────────
  console.log('[ai-enhance] clean_product_image: MOCK (Clipdrop credits needed to activate)');
  return mockEnhance(originalPublicUrl, 900);
}

async function enhanceFacelessModelLifestyle(originalPublicUrl: string): Promise<Buffer> {
  /**
   * TO ACTIVATE REAL AI:
   * 1. Add REPLICATE_API_TOKEN to secrets
   * 2. Use stability-ai/stable-diffusion-img2img or similar
   * 3. Pass getModeDefinition('faceless_model_lifestyle').realAiPrompt
   */

  // ── MOCK ─────────────────────────────────────────────────────────
  console.log('[ai-enhance] faceless_model_lifestyle: MOCK (Replicate integration needed)');
  return mockEnhance(originalPublicUrl, 1400);
}

async function enhanceLuxuryFlatlay(originalPublicUrl: string): Promise<Buffer> {
  // ── MOCK ─────────────────────────────────────────────────────────
  console.log('[ai-enhance] luxury_flatlay: MOCK');
  return mockEnhance(originalPublicUrl, 1200);
}

async function enhanceMannequinEcommerce(originalPublicUrl: string): Promise<Buffer> {
  // ── MOCK ─────────────────────────────────────────────────────────
  console.log('[ai-enhance] mannequin_ecommerce: MOCK');
  return mockEnhance(originalPublicUrl, 1000);
}

// ─────────────────────────────────────────────────────────────────
//  MAIN SERVICE
// ─────────────────────────────────────────────────────────────────

export const aiImageEnhanceService = {
  /**
   * Enhances an abaya image according to the selected mode.
   *
   * Flow for all modes except original_only:
   *   1. Mode handler produces an output Buffer (real AI or mock copy)
   *   2. Buffer is uploaded to Cloudinary ai_enhanced/ (or local fallback)
   *   3. Resulting URL is stored in AbayaDraft.aiImagePath
   *   4. Admin reviews original vs AI image before approving
   *
   * original_only: returns original URL unchanged, no processing.
   */
  async enhanceImage(
    originalPublicUrl: string,
    mode: EnhancementMode = 'clean_product_image',
  ): Promise<string> {

    if (mode === 'original_only') {
      return originalPublicUrl;
    }

    let outputBuffer: Buffer;

    switch (mode) {
      case 'clean_product_image':
        outputBuffer = await enhanceCleanProductImage(originalPublicUrl);
        break;
      case 'faceless_model_lifestyle':
        outputBuffer = await enhanceFacelessModelLifestyle(originalPublicUrl);
        break;
      case 'luxury_flatlay':
        outputBuffer = await enhanceLuxuryFlatlay(originalPublicUrl);
        break;
      case 'mannequin_ecommerce':
        outputBuffer = await enhanceMannequinEcommerce(originalPublicUrl);
        break;
      default:
        outputBuffer = await mockEnhance(originalPublicUrl, 800);
    }

    // Upload output to Cloudinary ai_enhanced/ (or local if not configured)
    const aiUrl = await storageService.uploadBufferToCloud(
      outputBuffer,
      `ai_${mode}_${uuidv4()}.jpg`,
      'ai_enhanced',
    );

    return aiUrl;
  },
};
