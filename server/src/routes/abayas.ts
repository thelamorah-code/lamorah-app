import { Router, Request, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const { category, limit, offset, active } = req.query;

    const where: any = {};
    
    if (category) {
      where.category = category as string;
    }
    
    if (active !== 'false') {
      where.isActive = true;
    }

    const abayas = await prisma.abaya.findMany({
      where,
      include: {
        images: {
          orderBy: { order: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit ? parseInt(limit as string) : undefined,
      skip: offset ? parseInt(offset as string) : undefined
    });

    res.json(abayas);
  } catch (error) {
    console.error('Get abayas error:', error);
    res.status(500).json({ error: 'Failed to get abayas' });
  }
});

router.get('/personalized', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { category, limit = '20' } = req.query;

    const behaviorEvents = await prisma.behaviorEvent.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    const categoryPreferences: Record<string, number> = {};
    behaviorEvents.forEach(event => {
      if (event.category) {
        categoryPreferences[event.category] = (categoryPreferences[event.category] || 0) + 1;
      }
    });

    const where: any = { isActive: true };
    if (category) {
      where.category = category as string;
    }

    let abayas = await prisma.abaya.findMany({
      where,
      include: {
        images: {
          orderBy: { order: 'asc' }
        }
      },
      take: parseInt(limit as string)
    });

    abayas = abayas.sort((a, b) => {
      const scoreA = (categoryPreferences[a.category] || 0) + 
                     (a.isMostLiked ? 3 : 0) + 
                     (a.isMostSaved ? 2 : 0) + 
                     (a.isMostGifted ? 1 : 0);
      const scoreB = (categoryPreferences[b.category] || 0) + 
                     (b.isMostLiked ? 3 : 0) + 
                     (b.isMostSaved ? 2 : 0) + 
                     (b.isMostGifted ? 1 : 0);
      return scoreB - scoreA;
    });

    res.json(abayas);
  } catch (error) {
    console.error('Get personalized abayas error:', error);
    res.status(500).json({ error: 'Failed to get personalized abayas' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const abaya = await prisma.abaya.findUnique({
      where: { id },
      include: {
        images: {
          orderBy: { order: 'asc' }
        },
        shippingFees: true,
        reviews: {
          where: { status: 'approved' },
          include: {
            user: {
              select: { name: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!abaya) {
      return res.status(404).json({ error: 'Abaya not found' });
    }

    res.json(abaya);
  } catch (error) {
    console.error('Get abaya error:', error);
    res.status(500).json({ error: 'Failed to get abaya' });
  }
});

router.post('/:id/reveal', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    await prisma.abaya.update({
      where: { id },
      data: { reveals: { increment: 1 } }
    });

    await prisma.behaviorEvent.create({
      data: {
        userId,
        abayaId: id,
        eventType: 'reveal'
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Reveal error:', error);
    res.status(500).json({ error: 'Failed to record reveal' });
  }
});

router.post('/:id/swipe', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { direction } = req.body;
    const userId = req.userId!;

    if (direction === 'right') {
      await prisma.abaya.update({
        where: { id },
        data: { swipeCountRight: { increment: 1 } }
      });
    }

    const abaya = await prisma.abaya.findUnique({
      where: { id },
      select: { category: true }
    });

    await prisma.behaviorEvent.create({
      data: {
        userId,
        abayaId: id,
        eventType: direction === 'right' ? 'swipe_right' : 'swipe_left',
        category: abaya?.category
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Swipe error:', error);
    res.status(500).json({ error: 'Failed to record swipe' });
  }
});

router.post('/:id/save', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    const existing = await prisma.savedAbaya.findUnique({
      where: {
        userId_abayaId: { userId, abayaId: id }
      }
    });

    if (existing) {
      return res.json({ success: true, alreadySaved: true });
    }

    await prisma.savedAbaya.create({
      data: { userId, abayaId: id }
    });

    await prisma.abaya.update({
      where: { id },
      data: { saves: { increment: 1 } }
    });

    const abaya = await prisma.abaya.findUnique({
      where: { id },
      select: { category: true }
    });

    await prisma.behaviorEvent.create({
      data: {
        userId,
        abayaId: id,
        eventType: 'save',
        category: abaya?.category
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Save error:', error);
    res.status(500).json({ error: 'Failed to save abaya' });
  }
});

router.delete('/:id/save', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    await prisma.savedAbaya.delete({
      where: {
        userId_abayaId: { userId, abayaId: id }
      }
    });

    await prisma.abaya.update({
      where: { id },
      data: { saves: { decrement: 1 } }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Unsave error:', error);
    res.status(500).json({ error: 'Failed to unsave abaya' });
  }
});

export default router;
