/**
 * DUPLICATE DETECTION SERVICE
 * ─────────────────────────────────────────────────────────────────
 * Compares a new image's CLIP embedding against all published abayas
 * and existing draft images to detect duplicates and similar designs.
 *
 * Thresholds (cosine similarity 0–1):
 *   >= 0.97  →  exact      (very likely the same image or same product)
 *   >= 0.88  →  similar    (same abaya design, different photography)
 *   <  0.88  →  none       (new design — clear to proceed)
 *
 * Results are stored on AbayaDraft.duplicateType, .duplicateScore,
 * and .possibleDuplicateOfId for display in DraftDetail.
 */

import prisma from '../utils/prisma';

export interface DuplicateResult {
  type: 'exact' | 'similar' | 'none';
  score: number;             // highest cosine similarity found (0–1)
  matchId: string | null;    // Abaya.id or AbayaDraft.id of closest match
  matchName: string | null;  // Name of closest match for display
  matchSource: 'abaya' | 'draft' | null;
}

// ─────────────────────────────────────────────────────────────────
//  Cosine similarity — standard dot-product / magnitude formula
// ─────────────────────────────────────────────────────────────────
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot  += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

function classifyScore(score: number): 'exact' | 'similar' | 'none' {
  if (score >= 0.97) return 'exact';
  if (score >= 0.88) return 'similar';
  return 'none';
}

export const duplicateDetectionService = {
  /**
   * Compare an embedding against all published abayas and existing drafts.
   *
   * @param embedding      512-dim CLIP vector for the new image
   * @param excludeDraftId Skip this draft ID when scanning drafts (the draft being processed)
   */
  async findDuplicates(
    embedding: number[],
    excludeDraftId?: string,
  ): Promise<DuplicateResult> {
    let bestScore = 0;
    let bestId: string | null = null;
    let bestName: string | null = null;
    let bestSource: 'abaya' | 'draft' | null = null;

    // ── 1. Compare against all published abayas with embeddings ────────
    const abayas = await prisma.abaya.findMany({
      where: { isActive: true, imageEmbedding: { not: undefined } } as any,
      select: { id: true, name: true, imageEmbedding: true },
    });

    for (const abaya of abayas) {
      const existing = abaya.imageEmbedding as number[] | null;
      if (!existing || existing.length === 0) continue;
      const score = cosineSimilarity(embedding, existing);
      if (score > bestScore) {
        bestScore = score;
        bestId    = abaya.id;
        bestName  = abaya.name;
        bestSource = 'abaya';
      }
    }

    // ── 2. Compare against existing drafts with embeddings ─────────────
    const drafts = await prisma.abayaDraft.findMany({
      where: {
        id: excludeDraftId ? { not: excludeDraftId } : undefined,
        imageEmbedding: { not: undefined } as any,
        status: { notIn: ['uploaded', 'failed'] },
      },
      select: { id: true, aiSuggestedName: true, name: true, imageEmbedding: true },
    });

    for (const draft of drafts) {
      const existing = draft.imageEmbedding as number[] | null;
      if (!existing || existing.length === 0) continue;
      const score = cosineSimilarity(embedding, existing);
      if (score > bestScore) {
        bestScore = score;
        bestId    = draft.id;
        bestName  = draft.name || draft.aiSuggestedName || 'Unnamed draft';
        bestSource = 'draft';
      }
    }

    const type = classifyScore(bestScore);

    if (type !== 'none') {
      console.log(
        `[duplicate] ${type.toUpperCase()} — score=${bestScore.toFixed(4)} ` +
        `match="${bestName}" (${bestSource}/${bestId?.slice(0, 8)})`,
      );
    } else {
      console.log(`[duplicate] No duplicate found (best score: ${bestScore.toFixed(4)})`);
    }

    return {
      type,
      score:       bestScore,
      matchId:     type !== 'none' ? bestId : null,
      matchName:   type !== 'none' ? bestName : null,
      matchSource: type !== 'none' ? bestSource : null,
    };
  },

  cosineSimilarity,
};
