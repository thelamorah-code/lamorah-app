import { v4 as uuidv4 } from 'uuid';
import { storageService } from './storageService';

export interface EnhancementOptions {
  removePhoneOverlay?: boolean;
  removePriceOverlay?: boolean;
  cleanBackground?: boolean;
  improveLighting?: boolean;
  makeWhiteBackground?: boolean;
}

export const aiImageEnhanceService = {
  /**
   * Enhances an abaya image for luxury ecommerce presentation.
   *
   * CURRENT: Mock mode — copies original image as placeholder.
   *
   * FUTURE (connect real AI): Replace the mock block below with a real API call.
   * Recommended: Replicate (stability-ai/stable-diffusion-img2img) or OpenAI image edit.
   *
   * The real AI should:
   *   1. Remove any phone numbers or text overlays from the image
   *   2. Remove any price overlays or watermarks
   *   3. Clean and neutralise the background (pure white preferred)
   *   4. Improve lighting and contrast for a professional studio look
   *   5. Preserve the abaya design, embroidery, and fabric texture exactly
   *   6. Do NOT change the garment style, shape, colour, or pattern
   *
   * Suggested real API call (Replicate):
   *   const output = await replicate.run("stability-ai/sdxl-inpainting", {
   *     input: {
   *       image: imageBase64,
   *       prompt: "professional luxury fashion photography, pure white background, studio lighting, high-end abaya, no text, no watermark",
   *       negative_prompt: "text, phone number, price, watermark, logo, low quality, blurry",
   *       strength: 0.35,  // low strength to preserve garment
   *     }
   *   });
   *
   * Suggested real API call (OpenAI):
   *   const result = await openai.images.edit({
   *     image: fs.createReadStream(imagePath),
   *     mask: maskBuffer,  // mask over background/overlays only
   *     prompt: "Remove all text overlays and clean the background to pure white. Keep the abaya design identical.",
   *     n: 1,
   *     size: "1024x1024",
   *   });
   */
  async enhanceImage(
    originalPublicUrl: string,
    _options: EnhancementOptions = {},
  ): Promise<string> {
    // --- MOCK MODE START ---
    // Simulates processing delay
    await new Promise(resolve => setTimeout(resolve, 900 + Math.random() * 600));

    // Creates a copy of the original as the "enhanced" placeholder
    const ext = originalPublicUrl.split('.').pop() || 'jpg';
    const newFilename = `ai_${uuidv4()}.${ext}`;
    const aiUrl = await storageService.copyFile(
      storageService.getAbsolutePath(originalPublicUrl),
      newFilename,
    );

    return aiUrl;
    // --- MOCK MODE END ---
  },
};
