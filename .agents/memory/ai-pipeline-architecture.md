---
name: AI image processing pipeline
description: Real Clipdrop + Replicate CLIP pipeline — status sequence, service boundaries, and callback design
---

## Rule
The bulk upload AI pipeline is fully real — no mock. Processing steps map directly to DraftStatus DB values so the admin panel can poll live progress.

## Status sequence
uploaded → cleaning → background_removal → embedding → duplicate_check → needs_review

`original_only` mode skips cleaning/background_removal, jumps straight to embedding.

## Service boundaries
- `aiImageEnhanceService.enhanceImage(url, mode, onStepChange?)` — Clipdrop text removal + bg removal. Calls `onStepChange('cleaning')` then `onStepChange('background_removal')` so the route can persist status to DB between steps.
- `embeddingService.getEmbedding(url)` — Replicate CLIP. Requires REPLICATE_API_TOKEN. Gracefully skips if token missing.
- `duplicateDetectionService.findDuplicates(embedding, excludeDraftId?)` — cosine similarity vs all published abayas + existing drafts.

## Background removal is optional
If Clipdrop bg removal fails, the text-cleaned result is used instead (logged as warning, not error). Text removal failure is a hard fail.

## Batch processing
Sequential (not parallel) to avoid Clipdrop/Replicate rate limits.

**Why:** Parallel would be faster but risks 429s from Clipdrop (~100 req/min limit) and Replicate cold starts.

**How to apply:** If speed is important later, add a concurrency limit of 2-3 with p-limit or similar.
