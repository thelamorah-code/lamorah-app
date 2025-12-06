import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/event', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { eventType, abayaId, category, emirate, metadata } = req.body;

    if (!eventType) {
      return res.status(400).json({ error: 'Event type is required' });
    }

    await prisma.behaviorEvent.create({
      data: {
        userId,
        abayaId,
        eventType,
        category,
        emirate,
        metadata
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Record event error:', error);
    res.status(500).json({ error: 'Failed to record event' });
  }
});

router.get('/preferences', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const events = await prisma.behaviorEvent.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 500
    });

    const categoryScores: Record<string, number> = {};
    const emirateUsage: Record<string, number> = {};
    const eventCounts: Record<string, number> = {};

    events.forEach(event => {
      eventCounts[event.eventType] = (eventCounts[event.eventType] || 0) + 1;
      
      if (event.category) {
        const weight = event.eventType === 'purchase' ? 10 :
                      event.eventType === 'save' ? 5 :
                      event.eventType === 'swipe_right' ? 3 :
                      event.eventType === 'reveal' ? 2 : 1;
        categoryScores[event.category] = (categoryScores[event.category] || 0) + weight;
      }
      
      if (event.emirate) {
        emirateUsage[event.emirate] = (emirateUsage[event.emirate] || 0) + 1;
      }
    });

    const topCategories = Object.entries(categoryScores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 4)
      .map(([category, score]) => ({ category, score }));

    res.json({
      totalEvents: events.length,
      eventCounts,
      topCategories,
      emirateUsage,
      lastActivity: events[0]?.createdAt || null
    });
  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({ error: 'Failed to get preferences' });
  }
});

router.get('/trending', async (req, res) => {
  try {
    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);

    const recentEvents = await prisma.behaviorEvent.groupBy({
      by: ['abayaId'],
      where: {
        createdAt: { gte: last7Days },
        abayaId: { not: null },
        eventType: { in: ['swipe_right', 'save', 'reveal', 'purchase'] }
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 20
    });

    const abayaIds = recentEvents.map(e => e.abayaId!).filter(Boolean);

    const abayas = await prisma.abaya.findMany({
      where: {
        id: { in: abayaIds },
        isActive: true
      },
      include: {
        images: {
          where: { isPrimary: true }
        }
      }
    });

    const trending = recentEvents.map(event => {
      const abaya = abayas.find(a => a.id === event.abayaId);
      return {
        abaya,
        engagementCount: event._count.id
      };
    }).filter(t => t.abaya);

    res.json(trending);
  } catch (error) {
    console.error('Get trending error:', error);
    res.status(500).json({ error: 'Failed to get trending' });
  }
});

export default router;
