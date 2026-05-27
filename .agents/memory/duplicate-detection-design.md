---
name: Duplicate detection thresholds and blocking
description: Cosine similarity thresholds, where blocking happens, and DB fields used
---

## Thresholds (cosine similarity 0–1)
- ≥ 0.97 → `exact` — blocks publishing via `draftPublishService.validateDraftForPublish()`
- ≥ 0.88 → `similar` — warning only, does not block
- < 0.88 → `none` — clear to publish

## DB fields on AbayaDraft
`imageEmbedding` (Json) · `duplicateScore` (Float) · `possibleDuplicateOfId` (String) · `duplicateType` (String) · `duplicateMatchSource` (String) · `duplicateMatchName` (String)

## DB fields on Abaya (published)
`imageEmbedding` (Json) — copied from draft at publish time by `draftPublishService.publish()`.

## UI treatment
- Exact: red banner, blocks publish button with error message
- Similar: amber banner with similarity % and match name, does not block publish

**Why:** Exact duplicates are likely upload mistakes. Similar warns admin but allows intentional colorway variants.
