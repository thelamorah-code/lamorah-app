/**
 * END-TO-END REAL AI PIPELINE TEST
 * Run: cd server && npx tsx scripts/test-pipeline.ts
 */

import fetch from 'node-fetch';
import FormData from 'form-data';
import https from 'https';
import http from 'http';

const BASE = 'http://localhost:3000/api/admin/bulk-upload';
const AUTH  = 'http://localhost:3000/api/admin/login';

function log(tag: string, msg: string) {
  const ts = new Date().toISOString().slice(11, 23);
  console.log(`[${ts}] ${tag.padEnd(20)} ${msg}`);
}
function sep(title: string) {
  console.log(`\n${'─'.repeat(62)}\n  ${title}\n${'─'.repeat(62)}`);
}
function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

function downloadBuffer(url: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http;
    mod.get(url, res => {
      const chunks: Buffer[] = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

async function main() {
  // ── 1. LOGIN ──────────────────────────────────────────────────────────────
  sep('STEP 1 — Admin login');
  const lr = await fetch(AUTH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@thelamorah.com', password: 'Lamorah2025!' }),
  });
  const lb = await lr.json() as any;
  if (!lr.ok) { log('AUTH', `✕ FAILED: ${JSON.stringify(lb)}`); process.exit(1); }
  const token = lb.token;
  const H = { Authorization: `Bearer ${token}` };
  log('AUTH', `✓ Token: ${token.slice(0, 30)}...`);

  // ── 2. DOWNLOAD SAMPLE IMAGE ──────────────────────────────────────────────
  sep('STEP 2 — Download sample image');
  // Public domain modest fashion photo with text overlays typical in abaya listings
  const IMG_URL = 'https://images.unsplash.com/photo-1583623025817-d180a2221d0a?w=600&q=80';
  log('IMAGE', `Downloading: ${IMG_URL.slice(0, 55)}...`);
  let imgBuf: Buffer;
  try {
    imgBuf = await downloadBuffer(IMG_URL);
    log('IMAGE', `✓ ${Math.round(imgBuf.length / 1024)} KB downloaded`);
  } catch (e: any) {
    log('IMAGE', `Download failed (${e.message}) — using minimal test JPEG`);
    // Minimal 1×1 white JPEG — enough to confirm API calls fire
    imgBuf = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARC'+'AABAAEDASIA2gABEQECEQH/xABFAAEBAAAAAAAAAAAAAAAAAAAACQEBAQAAAAAAAAAAAAAAAAAAAAoQEQAAAAAAAAAAAAAAAAAAAAARE'+'QAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AmoAB/9k=', 'base64');
    log('IMAGE', `Using fallback JPEG (${imgBuf.length} bytes)`);
  }

  // ── 3. UPLOAD → CREATE DRAFT ──────────────────────────────────────────────
  sep('STEP 3 — Upload image → create draft');
  const form = new FormData();
  form.append('images', imgBuf, { filename: 'test-abaya.jpg', contentType: 'image/jpeg' });
  form.append('label', `Pipeline-Test-${Date.now()}`);
  form.append('defaultEnhancementMode', 'clean_product_image');

  const ur = await fetch(`${BASE}/images`, {
    method: 'POST',
    headers: { ...H, ...form.getHeaders() },
    body: form,
  });
  const ub = await ur.json() as any;
  if (!ur.ok) { log('UPLOAD', `✕ FAILED: ${JSON.stringify(ub)}`); process.exit(1); }

  const draft     = ub.drafts[0];
  const batchId   = ub.batch.id;
  const draftId   = draft.id;
  log('UPLOAD', `✓ Batch  id=${batchId}`);
  log('UPLOAD', `✓ Draft  id=${draftId}`);
  log('UPLOAD', `  originalImagePath = ${draft.originalImagePath}`);
  log('UPLOAD', `  status            = ${draft.status}`);
  log('UPLOAD', `  enhancementMode   = ${draft.enhancementMode}`);

  // ── 4. TRIGGER AI PIPELINE ────────────────────────────────────────────────
  sep('STEP 4 — Trigger full AI pipeline');
  log('PIPELINE', 'POST /drafts/:id/process — calling Clipdrop + Replicate...');
  const t0 = Date.now();

  const pr = await fetch(`${BASE}/drafts/${draftId}/process`, {
    method: 'POST',
    headers: H,
  });
  const pb = await pr.json() as any;
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  log('PIPELINE', `← Response in ${elapsed}s   HTTP ${pr.status}`);

  if (!pr.ok) {
    sep('REAL API ERROR — no silent fallback');
    console.log(JSON.stringify(pb, null, 2));
    process.exit(1);
  }

  // ── 5. FETCH FULL FINAL STATE ──────────────────────────────────────────────
  sep('STEP 5 — Fetch final draft state from DB');
  const fr = await fetch(`${BASE}/drafts/${draftId}`, { headers: H });
  const final = await fr.json() as any;

  // ── RESULTS ──────────────────────────────────────────────────────────────
  sep('RESULT — Image URLs');
  log('original    ', final.originalImagePath ?? '(none)');
  log('ai enhanced ', final.aiImagePath        ?? '✕ NOT generated');
  log('approved    ', final.approvedImagePath  ?? '(none)');

  sep('RESULT — Clipdrop (text + bg removal)');
  if (final.aiImagePath) {
    log('TEXT REMOVAL   ', '✓ Ran — produced aiImagePath');
    log('BG REMOVAL     ', `✓ Ran (or skipped w/ warning) — final URL: ${final.aiImagePath.slice(0, 70)}`);
  } else {
    log('CLIPDROP       ', '✕ Did NOT produce an aiImagePath');
    log('aiError        ', final.aiError ?? '(no error message)');
  }

  sep('RESULT — Replicate CLIP Embedding');
  const emb = final.imageEmbedding as number[] | null;
  if (emb && Array.isArray(emb) && emb.length > 0) {
    const norm = Math.sqrt(emb.reduce((s: number, v: number) => s + v * v, 0));
    log('✓ GENERATED    ', `dims=${emb.length}   L2 norm=${norm.toFixed(4)}`);
    log('first 8 values ', `[${emb.slice(0, 8).map((n: number) => n.toFixed(5)).join(', ')}]`);
    log('value range    ', `min=${Math.min(...emb).toFixed(5)}  max=${Math.max(...emb).toFixed(5)}`);
  } else {
    log('✕ NOT generated', `status=${final.status}  aiError=${final.aiError ?? '(none)'}`);
  }

  sep('RESULT — Duplicate Detection');
  if (final.duplicateType != null) {
    const pct = final.duplicateScore != null ? `${(final.duplicateScore * 100).toFixed(2)}%` : '—';
    const verdict = final.duplicateType === 'none'
      ? '✓ No duplicate found'
      : final.duplicateType === 'exact'
      ? `✕ EXACT DUPLICATE (${pct}) — publish BLOCKED`
      : `⚠ SIMILAR (${pct}) — warning shown, publish allowed`;
    log('verdict        ', verdict);
    log('duplicateType  ', final.duplicateType);
    log('score          ', pct);
    log('matchName      ', final.duplicateMatchName  ?? '(none)');
    log('matchSource    ', final.duplicateMatchSource ?? '(none)');
    log('matchId        ', final.possibleDuplicateOfId ?? '(none)');
  } else {
    log('✕ NOT run      ', `aiError=${final.aiError ?? '(none)'}`);
  }

  sep('RESULT — DB Fields Saved');
  const fields: [string, any][] = [
    ['status',          final.status],
    ['aiError',         final.aiError         ?? '(none)'],
    ['aiSuggestedName', final.aiSuggestedName  ?? '(none)'],
    ['aiColor',         final.aiColor          ?? '(none)'],
    ['aiFabric',        final.aiFabric         ?? '(none)'],
    ['aiStyle',         final.aiStyle          ?? '(none)'],
    ['aiCategory',      final.aiCategory       ?? '(none)'],
    ['aiLuxuryLevel',   final.aiLuxuryLevel    ?? '(none)'],
    ['duplicateType',   final.duplicateType    ?? '(null)'],
    ['duplicateScore',  final.duplicateScore   ?? '(null)'],
    ['embeddingDims',   Array.isArray(final.imageEmbedding) ? final.imageEmbedding.length : '(null)'],
    ['retryCount',      final.retryCount       ?? 0],
  ];
  for (const [k, v] of fields) log(k.padEnd(18), String(v));

  const flags = ['flagPhoneOverlay','flagPriceOverlay','flagLowQuality','flagClutteredBackground','flagFaceVisible','flagColorLowConfidence'];
  const raisedFlags = flags.filter(f => final[f]);
  log('quality flags  ', raisedFlags.length ? raisedFlags.join(', ') : '(none raised)');

  sep('PIPELINE SUMMARY');
  const clipdropOk = !!final.aiImagePath;
  const embeddingOk = Array.isArray(final.imageEmbedding) && final.imageEmbedding.length > 0;
  const dupCheckOk = final.duplicateType != null;
  const allOk = final.status === 'needs_review';

  console.log(`  Clipdrop text+bg removal : ${clipdropOk ? '✓' : '✕'}`);
  console.log(`  Replicate CLIP embedding : ${embeddingOk ? '✓' : '✕'}`);
  console.log(`  Duplicate detection      : ${dupCheckOk ? '✓' : '✕'}`);
  console.log(`  Final status             : ${final.status}`);
  console.log(`\n  ${allOk ? '✓ FULL PIPELINE SUCCESS' : `✕ INCOMPLETE — status=${final.status}`}`);
  console.log(`\n  Draft ID  : ${draftId}`);
  console.log(`  Admin URL : http://localhost:8080/drafts/${draftId}\n`);
}

main().catch(e => { console.error('\n✕ Unhandled error:', e.message || e); process.exit(1); });
