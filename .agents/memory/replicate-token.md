---
name: Replicate API token requirement
description: REPLICATE_API_TOKEN status and graceful degradation behavior
---

## Status
As of May 2026: REPLICATE_API_TOKEN is NOT configured as a Replit secret.

## Behavior when missing
`embeddingService.isConfigured()` returns false → pipeline skips embedding + duplicate check entirely → draft goes directly to `needs_review` with aiError = "Embedding skipped: REPLICATE_API_TOKEN not configured."

The DraftDetail admin UI shows a yellow info bar with a link to get a free token at replicate.com/account/api-tokens.

## Model used
andreasjansson/clip-features v75b33f25 — returns 512-dim CLIP vector. Free tier on Replicate includes generous credits.

**How to apply:** When the user asks about duplicate detection not working, check REPLICATE_API_TOKEN first.
