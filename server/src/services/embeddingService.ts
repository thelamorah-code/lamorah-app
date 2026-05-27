/**
 * CLIP IMAGE EMBEDDING SERVICE
 * ─────────────────────────────────────────────────────────────────
 * Uses Replicate's andreasjansson/clip-features model to produce a
 * 512-dimensional embedding vector for any image URL.
 *
 * Requires: REPLICATE_API_TOKEN environment secret
 * Get one free at: https://replicate.com/account/api-tokens
 *
 * The embeddings are used for:
 *   1. Duplicate detection (cosine similarity vs. existing abayas)
 *   2. Future: semantic similarity search, recommendation signals
 */

import fetch from 'node-fetch';

const REPLICATE_API = 'https://api.replicate.com/v1/predictions';

// andreasjansson/clip-features — returns [{input, embedding: number[]}] per input
// Version verified 2026-05-27 via /v1/models/andreasjansson/clip-features/versions
const CLIP_MODEL_VERSION = '75b33f253f7714a281ad3e9b28f63e3232d583716ef6718f2e46641077ea040a';

const MAX_POLL_ATTEMPTS = 60;   // 60 × 2s = 2 minutes max
const POLL_INTERVAL_MS  = 2000;

function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms));
}

export const embeddingService = {
  isConfigured(): boolean {
    return !!process.env.REPLICATE_API_TOKEN;
  },

  /**
   * Generate a 512-dim CLIP embedding for a public image URL.
   * Throws clearly if REPLICATE_API_TOKEN is missing or Replicate fails.
   *
   * @param imageUrl  Public URL of the image (Cloudinary URL works perfectly)
   * @returns         Array of 512 floats — the CLIP feature vector
   */
  async getEmbedding(imageUrl: string): Promise<number[]> {
    const apiKey = process.env.REPLICATE_API_TOKEN;
    if (!apiKey) {
      throw new Error(
        'REPLICATE_API_TOKEN is not configured. ' +
        'Add your token at https://replicate.com/account/api-tokens then add it as a Replit secret.',
      );
    }

    console.log(`[embedding] Generating CLIP embedding for: ${imageUrl.slice(0, 80)}...`);

    // 1. Submit prediction to Replicate
    const createRes = await (fetch as any)(REPLICATE_API, {
      method: 'POST',
      headers: {
        Authorization: `Token ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        version: CLIP_MODEL_VERSION,
        input: { inputs: imageUrl },
      }),
    });

    if (!createRes.ok) {
      const body = await createRes.text();
      if (createRes.status === 402) {
        // Billing not yet active — treat like unconfigured; caller skips embedding gracefully
        const err = new Error(`Replicate billing required: add credits at https://replicate.com/account/billing then retry. (HTTP 402)`);
        (err as any).isBillingError = true;
        throw err;
      }
      throw new Error(`Replicate prediction create failed ${createRes.status}: ${body.slice(0, 300)}`);
    }

    const prediction = await createRes.json() as any;
    const pollUrl: string = prediction.urls?.get;
    if (!pollUrl) {
      throw new Error(`Replicate did not return a poll URL: ${JSON.stringify(prediction).slice(0, 200)}`);
    }

    console.log(`[embedding] Prediction ${prediction.id} submitted — polling for result...`);

    // 2. Poll until complete
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
      await sleep(POLL_INTERVAL_MS);

      const pollRes = await (fetch as any)(pollUrl, {
        headers: { Authorization: `Token ${apiKey}` },
      });
      const result = await pollRes.json() as any;

      if (result.status === 'succeeded') {
        const output = result.output;
        if (!Array.isArray(output) || output.length === 0) {
          throw new Error(`Replicate returned unexpected output shape: ${JSON.stringify(output).slice(0, 200)}`);
        }
        // Model returns [{input: string, embedding: number[]}]
        // Extract the embedding from the first result object
        let embedding: number[];
        if (typeof output[0] === 'object' && output[0] !== null && 'embedding' in output[0]) {
          embedding = output[0].embedding;
        } else if (typeof output[0] === 'number') {
          // Flat array fallback (older API response shape)
          embedding = output;
        } else {
          throw new Error(`Unexpected CLIP output shape: ${JSON.stringify(output[0]).slice(0, 100)}`);
        }
        console.log(`[embedding] Done ✓  vector dims: ${embedding.length}`);
        return embedding;
      }

      if (result.status === 'failed') {
        throw new Error(`Replicate prediction failed: ${result.error || 'unknown error'}`);
      }

      if (result.status === 'canceled') {
        throw new Error('Replicate prediction was canceled');
      }

      console.log(`[embedding] Status: ${result.status} (attempt ${attempt + 1}/${MAX_POLL_ATTEMPTS})`);
    }

    throw new Error('Replicate prediction timed out after 2 minutes');
  },
};
