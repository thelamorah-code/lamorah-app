import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../utils/prisma';
import { authenticateToken, requireAdmin, AuthRequest } from '../middleware/auth';
import { storageService } from '../services/storageService';
import { aiTaggingService } from '../services/aiTaggingService';
import { aiImageEnhanceService } from '../services/aiImageEnhanceService';
import { draftPublishService } from '../services/draftPublishService';

const router = Router();
router.use(authenticateToken);
router.use(requireAdmin);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, storageService.getUploadDir()),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${uuidv4()}${ext}`);
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /jpeg|jpg|png|webp/.test(path.extname(file.originalname).toLowerCase());
    ok ? cb(null, true) : cb(new Error('Only image files allowed'));
  },
});

// POST /images — bulk upload images, create batch + drafts
router.post('/images', upload.array('images', 50), async (req: AuthRequest, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No images uploaded' });
    }

    const { label } = req.body;
    const adminId = req.userId!;

    const batch = await prisma.uploadBatch.create({
      data: {
        adminId,
        label: label || null,
        totalCount: files.length,
      },
    });

    const validModes = ['clean_product_image', 'faceless_model_lifestyle', 'luxury_flatlay', 'mannequin_ecommerce', 'original_only'];
    const defaultMode = validModes.includes(req.body.defaultEnhancementMode)
      ? req.body.defaultEnhancementMode
      : 'clean_product_image';

    // Upload originals to Cloudinary (if enabled), fall back to local paths
    const drafts = await Promise.all(
      files.map(async file => {
        const localPath = file.path;
        let originalImagePath = `/uploads/${file.filename}`;
        try {
          originalImagePath = await storageService.uploadToCloud(localPath, 'originals');
        } catch (uploadErr: any) {
          console.warn('[bulk-upload] Cloudinary upload failed, using local path:', uploadErr.message);
        }
        return prisma.abayaDraft.create({
          data: {
            batchId: batch.id,
            uploadedBy: adminId,
            status: 'uploaded',
            originalImagePath,
            enhancementMode: defaultMode as any,
          },
        });
      })
    );

    res.json({ batch, drafts });
  } catch (err) {
    console.error('Bulk upload error:', err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// GET /drafts — list all drafts with optional filters
router.get('/drafts', async (req: AuthRequest, res: Response) => {
  try {
    const { status, batchId, page = '1', limit = '20' } = req.query;
    const where: any = {};
    if (status) where.status = status;
    if (batchId) where.batchId = batchId;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [drafts, total] = await Promise.all([
      prisma.abayaDraft.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        skip,
        include: { batch: { select: { id: true, label: true } } },
      }),
      prisma.abayaDraft.count({ where }),
    ]);

    res.json({ drafts, total, page: parseInt(page as string), limit: parseInt(limit as string) });
  } catch (err) {
    console.error('List drafts error:', err);
    res.status(500).json({ error: 'Failed to list drafts' });
  }
});

// GET /batches — list all batches
router.get('/batches', async (_req: AuthRequest, res: Response) => {
  try {
    const batches = await prisma.uploadBatch.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { drafts: true } } },
    });
    res.json(batches);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list batches' });
  }
});

// GET /drafts/:id — single draft detail
router.get('/drafts/:id', async (req: AuthRequest, res: Response) => {
  try {
    const draft = await prisma.abayaDraft.findUnique({
      where: { id: req.params.id },
      include: { batch: true },
    });
    if (!draft) return res.status(404).json({ error: 'Draft not found' });
    res.json(draft);
  } catch (err) {
    res.status(500).json({ error: 'Failed to get draft' });
  }
});

// PATCH /drafts/:id — edit admin fields + quality flags
router.patch('/drafts/:id', async (req: AuthRequest, res: Response) => {
  try {
    const textFields = [
      'name', 'price', 'category', 'brand', 'material', 'fabric',
      'style', 'colors', 'adminNotes', 'status', 'enhancementMode',
      'aiSuggestedName', 'aiColor', 'aiFabric', 'aiStyle', 'aiCut',
      'aiSleeveType', 'aiOccasion', 'aiEmbroideryLevel', 'aiOpenClosed',
      'aiLuxuryLevel', 'aiDescription', 'aiCategory',
    ];
    const flagFields = [
      'flagPhoneOverlay', 'flagPriceOverlay', 'flagLowQuality',
      'flagClutteredBackground', 'flagFaceVisible', 'flagColorLowConfidence',
      'flagMissingPrice', 'flagMissingSeller',
    ];
    const data: any = {};
    for (const key of textFields) {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    }
    for (const key of flagFields) {
      if (req.body[key] !== undefined) data[key] = Boolean(req.body[key]);
    }
    if (data.price !== undefined) data.price = parseFloat(data.price);

    const draft = await prisma.abayaDraft.update({
      where: { id: req.params.id },
      data,
    });
    res.json(draft);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update draft' });
  }
});

// POST /drafts/:id/process — run mock AI on one draft
router.post('/drafts/:id/process', async (req: AuthRequest, res: Response) => {
  try {
    const draft = await prisma.abayaDraft.findUnique({ where: { id: req.params.id } });
    if (!draft) return res.status(404).json({ error: 'Draft not found' });

    await prisma.abayaDraft.update({ where: { id: draft.id }, data: { status: 'processing' } });

    try {
      const mode = (draft.enhancementMode as any) || 'clean_product_image';
      const [tags, aiImagePath] = await Promise.all([
        aiTaggingService.analyzeImage(draft.originalImagePath),
        aiImageEnhanceService.enhanceImage(draft.originalImagePath, mode),
      ]);

      const updated = await prisma.abayaDraft.update({
        where: { id: draft.id },
        data: {
          status: 'needs_review',
          aiImagePath,
          aiSuggestedName: tags.suggestedName,
          aiColor: tags.color,
          aiFabric: tags.fabric,
          aiStyle: tags.style,
          aiCut: tags.cut,
          aiSleeveType: tags.sleeveType,
          aiOccasion: tags.occasion,
          aiEmbroideryLevel: tags.embroideryLevel,
          aiOpenClosed: tags.openClosed,
          aiLuxuryLevel: tags.luxuryLevel,
          aiDescription: tags.description,
          aiCategory: tags.suggestedCategory,
          flagPhoneOverlay: tags.qualityFlags.flagPhoneOverlay,
          flagPriceOverlay: tags.qualityFlags.flagPriceOverlay,
          flagLowQuality: tags.qualityFlags.flagLowQuality,
          flagClutteredBackground: tags.qualityFlags.flagClutteredBackground,
          flagFaceVisible: tags.qualityFlags.flagFaceVisible,
          flagColorLowConfidence: tags.qualityFlags.flagColorLowConfidence,
          flagMissingPrice: tags.qualityFlags.flagMissingPrice,
          flagMissingSeller: tags.qualityFlags.flagMissingSeller,
          aiError: null,
        },
      });

      await updateBatchProgress(draft.batchId);
      res.json(updated);
    } catch (aiErr: any) {
      await prisma.abayaDraft.update({
        where: { id: draft.id },
        data: { status: 'failed', aiError: aiErr.message || 'AI processing failed' },
      });
      await updateBatchProgress(draft.batchId, true);
      res.status(500).json({ error: 'AI processing failed', detail: aiErr.message });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to process draft' });
  }
});

// POST /batches/:batchId/process-all — process all drafts in batch
router.post('/batches/:batchId/process-all', async (req: AuthRequest, res: Response) => {
  try {
    const drafts = await prisma.abayaDraft.findMany({
      where: {
        batchId: req.params.batchId,
        status: { in: ['uploaded', 'failed'] },
      },
    });

    res.json({ message: `Processing ${drafts.length} drafts`, count: drafts.length });

    for (const draft of drafts) {
      try {
        await prisma.abayaDraft.update({ where: { id: draft.id }, data: { status: 'processing' } });
        const draftMode = (draft.enhancementMode as any) || 'clean_product_image';
        const [tags, aiImagePath] = await Promise.all([
          aiTaggingService.analyzeImage(draft.originalImagePath),
          aiImageEnhanceService.enhanceImage(draft.originalImagePath, draftMode),
        ]);
        await prisma.abayaDraft.update({
          where: { id: draft.id },
          data: {
            status: 'needs_review',
            aiImagePath,
            aiSuggestedName: tags.suggestedName,
            aiColor: tags.color,
            aiFabric: tags.fabric,
            aiStyle: tags.style,
            aiCut: tags.cut,
            aiSleeveType: tags.sleeveType,
            aiOccasion: tags.occasion,
            aiEmbroideryLevel: tags.embroideryLevel,
            aiOpenClosed: tags.openClosed,
            aiLuxuryLevel: tags.luxuryLevel,
            aiDescription: tags.description,
            aiCategory: tags.suggestedCategory,
            flagPhoneOverlay: tags.qualityFlags.flagPhoneOverlay,
            flagPriceOverlay: tags.qualityFlags.flagPriceOverlay,
            flagLowQuality: tags.qualityFlags.flagLowQuality,
            flagClutteredBackground: tags.qualityFlags.flagClutteredBackground,
            flagFaceVisible: tags.qualityFlags.flagFaceVisible,
            flagColorLowConfidence: tags.qualityFlags.flagColorLowConfidence,
            flagMissingPrice: tags.qualityFlags.flagMissingPrice,
            flagMissingSeller: tags.qualityFlags.flagMissingSeller,
            aiError: null,
          },
        });
        await updateBatchProgress(draft.batchId);
      } catch (aiErr: any) {
        await prisma.abayaDraft.update({
          where: { id: draft.id },
          data: { status: 'failed', aiError: aiErr.message, retryCount: { increment: 1 } },
        });
        await updateBatchProgress(draft.batchId, true);
      }
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to start batch processing' });
  }
});

// POST /drafts/:id/approve-image — choose original or AI image
router.post('/drafts/:id/approve-image', async (req: AuthRequest, res: Response) => {
  try {
    const { imageChoice } = req.body as { imageChoice: 'original' | 'ai' };
    const draft = await prisma.abayaDraft.findUnique({ where: { id: req.params.id } });
    if (!draft) return res.status(404).json({ error: 'Draft not found' });

    const approvedImagePath = imageChoice === 'ai' && draft.aiImagePath
      ? draft.aiImagePath
      : draft.originalImagePath;

    const updated = await prisma.abayaDraft.update({
      where: { id: draft.id },
      data: { approvedImagePath },
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to set approved image' });
  }
});

// POST /drafts/:id/retry — retry failed draft
router.post('/drafts/:id/retry', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.abayaDraft.update({
      where: { id: req.params.id },
      data: { status: 'uploaded', aiError: null },
    });
    res.json({ message: 'Draft reset to uploaded. Trigger process to retry.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retry draft' });
  }
});

// POST /drafts/:id/publish — publish one approved draft
router.post('/drafts/:id/publish', async (req: AuthRequest, res: Response) => {
  try {
    const result = await draftPublishService.publish(req.params.id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to publish draft' });
  }
});

// POST /bulk-approve — approve selected drafts
router.post('/bulk-approve', async (req: AuthRequest, res: Response) => {
  try {
    const { draftIds } = req.body as { draftIds: string[] };
    if (!draftIds?.length) return res.status(400).json({ error: 'No draft IDs provided' });

    await prisma.abayaDraft.updateMany({
      where: { id: { in: draftIds }, status: { in: ['needs_review', 'ai_ready'] } },
      data: { status: 'approved' },
    });

    res.json({ message: `Approved ${draftIds.length} drafts` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bulk approve' });
  }
});

// POST /bulk-publish — publish selected approved drafts
router.post('/bulk-publish', async (req: AuthRequest, res: Response) => {
  try {
    const { draftIds } = req.body as { draftIds: string[] };
    if (!draftIds?.length) return res.status(400).json({ error: 'No draft IDs provided' });

    const results: { id: string; abayaId?: string; error?: string }[] = [];
    for (const id of draftIds) {
      try {
        const r = await draftPublishService.publish(id);
        results.push({ id, abayaId: r.abayaId });
      } catch (e: any) {
        results.push({ id, error: e.message });
      }
    }
    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bulk publish' });
  }
});

// DELETE /drafts/:id — delete draft (keeps original image)
router.delete('/drafts/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.abayaDraft.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete draft' });
  }
});

async function updateBatchProgress(batchId: string | null, failed = false) {
  if (!batchId) return;
  const field = failed ? { failCount: { increment: 1 } } : { doneCount: { increment: 1 } };
  await prisma.uploadBatch.update({ where: { id: batchId }, data: field });
}

export default router;
