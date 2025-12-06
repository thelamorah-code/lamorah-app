import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/saved', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const savedAbayas = await prisma.savedAbaya.findMany({
      where: { userId },
      include: {
        abaya: {
          include: {
            images: {
              where: { isPrimary: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(savedAbayas.map(s => s.abaya));
  } catch (error) {
    console.error('Get saved abayas error:', error);
    res.status(500).json({ error: 'Failed to get saved abayas' });
  }
});

router.patch('/settings', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { emirate, notificationsEnabled, hasSeenTutorial, hasCompletedOnboarding, name } = req.body;

    const updateData: any = {};
    if (emirate !== undefined) updateData.emirate = emirate;
    if (notificationsEnabled !== undefined) updateData.notificationsEnabled = notificationsEnabled;
    if (hasSeenTutorial !== undefined) updateData.hasSeenTutorial = hasSeenTutorial;
    if (hasCompletedOnboarding !== undefined) updateData.hasCompletedOnboarding = hasCompletedOnboarding;
    if (name !== undefined) updateData.name = name;

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData
    });

    res.json({
      id: user.id,
      name: user.name,
      emirate: user.emirate,
      notificationsEnabled: user.notificationsEnabled,
      hasSeenTutorial: user.hasSeenTutorial,
      hasCompletedOnboarding: user.hasCompletedOnboarding
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

router.get('/stats', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const [savedCount, ordersCount, reviewsCount] = await Promise.all([
      prisma.savedAbaya.count({ where: { userId } }),
      prisma.order.count({ where: { userId } }),
      prisma.review.count({ where: { userId } })
    ]);

    const behaviorEvents = await prisma.behaviorEvent.findMany({
      where: { userId },
      select: { eventType: true }
    });

    const swipesRight = behaviorEvents.filter(e => e.eventType === 'swipe_right').length;
    const swipesLeft = behaviorEvents.filter(e => e.eventType === 'swipe_left').length;
    const reveals = behaviorEvents.filter(e => e.eventType === 'reveal').length;

    res.json({
      saved: savedCount,
      orders: ordersCount,
      reviews: reviewsCount,
      swipesRight,
      swipesLeft,
      reveals
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

router.post('/device-token', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { token, platform } = req.body;

    await prisma.deviceToken.upsert({
      where: { token },
      update: { userId, platform },
      create: { userId, token, platform }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Save device token error:', error);
    res.status(500).json({ error: 'Failed to save device token' });
  }
});

export default router;
