import { Router } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);
router.use(requireAdmin);

router.get('/overview', async (req, res) => {
  try {
    const [
      totalAbayas,
      activeAbayas,
      totalUsers,
      totalOrders,
      pendingOrders,
      pendingReviews
    ] = await Promise.all([
      prisma.abaya.count(),
      prisma.abaya.count({ where: { isActive: true } }),
      prisma.user.count(),
      prisma.order.count(),
      prisma.order.count({ where: { orderStatus: 'pending' } }),
      prisma.review.count({ where: { status: 'pending' } })
    ]);

    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);

    const [recentOrders, recentUsers] = await Promise.all([
      prisma.order.count({ where: { createdAt: { gte: last30Days } } }),
      prisma.user.count({ where: { createdAt: { gte: last30Days } } })
    ]);

    const totalRevenue = await prisma.order.aggregate({
      where: { paymentStatus: 'paid' },
      _sum: { total: true }
    });

    res.json({
      totalAbayas,
      activeAbayas,
      totalUsers,
      totalOrders,
      pendingOrders,
      pendingReviews,
      recentOrders,
      recentUsers,
      totalRevenue: totalRevenue._sum.total || 0
    });
  } catch (error) {
    console.error('Get overview error:', error);
    res.status(500).json({ error: 'Failed to get overview' });
  }
});

router.get('/most-saved', async (req, res) => {
  try {
    const abayas = await prisma.abaya.findMany({
      orderBy: { saves: 'desc' },
      take: 20,
      include: {
        images: { where: { isPrimary: true } }
      }
    });

    res.json(abayas);
  } catch (error) {
    console.error('Get most saved error:', error);
    res.status(500).json({ error: 'Failed to get most saved' });
  }
});

router.get('/most-gifted', async (req, res) => {
  try {
    const abayas = await prisma.abaya.findMany({
      orderBy: { gifts: 'desc' },
      take: 20,
      include: {
        images: { where: { isPrimary: true } }
      }
    });

    res.json(abayas);
  } catch (error) {
    console.error('Get most gifted error:', error);
    res.status(500).json({ error: 'Failed to get most gifted' });
  }
});

router.get('/most-liked', async (req, res) => {
  try {
    const abayas = await prisma.abaya.findMany({
      orderBy: { swipeCountRight: 'desc' },
      take: 20,
      include: {
        images: { where: { isPrimary: true } }
      }
    });

    res.json(abayas);
  } catch (error) {
    console.error('Get most liked error:', error);
    res.status(500).json({ error: 'Failed to get most liked' });
  }
});

router.get('/best-selling', async (req, res) => {
  try {
    const abayas = await prisma.abaya.findMany({
      orderBy: { purchases: 'desc' },
      take: 20,
      include: {
        images: { where: { isPrimary: true } }
      }
    });

    res.json(abayas);
  } catch (error) {
    console.error('Get best selling error:', error);
    res.status(500).json({ error: 'Failed to get best selling' });
  }
});

router.get('/trending-materials', async (req, res) => {
  try {
    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);

    const materials = await prisma.abaya.groupBy({
      by: ['material'],
      _sum: {
        swipeCountRight: true,
        saves: true,
        purchases: true
      },
      _count: { id: true },
      orderBy: { _sum: { saves: 'desc' } },
      take: 10
    });

    res.json(materials.map(m => ({
      material: m.material,
      totalSwipes: m._sum.swipeCountRight,
      totalSaves: m._sum.saves,
      totalPurchases: m._sum.purchases,
      count: m._count.id
    })));
  } catch (error) {
    console.error('Get trending materials error:', error);
    res.status(500).json({ error: 'Failed to get trending materials' });
  }
});

router.get('/trending-categories', async (req, res) => {
  try {
    const categories = await prisma.abaya.groupBy({
      by: ['category'],
      _sum: {
        swipeCountRight: true,
        saves: true,
        purchases: true,
        reveals: true
      },
      _count: { id: true },
      orderBy: { _sum: { saves: 'desc' } }
    });

    res.json(categories.map(c => ({
      category: c.category,
      totalSwipes: c._sum.swipeCountRight,
      totalSaves: c._sum.saves,
      totalPurchases: c._sum.purchases,
      totalReveals: c._sum.reveals,
      count: c._count.id
    })));
  } catch (error) {
    console.error('Get trending categories error:', error);
    res.status(500).json({ error: 'Failed to get trending categories' });
  }
});

router.get('/declining-interest', async (req, res) => {
  try {
    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);
    
    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);

    const recentEvents = await prisma.behaviorEvent.groupBy({
      by: ['abayaId'],
      where: {
        createdAt: { gte: last7Days },
        abayaId: { not: null }
      },
      _count: { id: true }
    });

    const olderEvents = await prisma.behaviorEvent.groupBy({
      by: ['abayaId'],
      where: {
        createdAt: { gte: last30Days, lt: last7Days },
        abayaId: { not: null }
      },
      _count: { id: true }
    });

    const recentMap = new Map(recentEvents.map(e => [e.abayaId, e._count.id]));
    const olderMap = new Map(olderEvents.map(e => [e.abayaId, e._count.id]));

    const declining: { abayaId: string; recentCount: number; olderCount: number; decline: number }[] = [];

    olderMap.forEach((olderCount, abayaId) => {
      if (!abayaId) return;
      const recentCount = recentMap.get(abayaId) || 0;
      const normalizedOlder = olderCount / 3;
      
      if (normalizedOlder > 5 && recentCount < normalizedOlder * 0.5) {
        declining.push({
          abayaId,
          recentCount,
          olderCount,
          decline: ((normalizedOlder - recentCount) / normalizedOlder) * 100
        });
      }
    });

    declining.sort((a, b) => b.decline - a.decline);

    const abayaIds = declining.slice(0, 20).map(d => d.abayaId);
    const abayas = await prisma.abaya.findMany({
      where: { id: { in: abayaIds } },
      include: { images: { where: { isPrimary: true } } }
    });

    const result = declining.slice(0, 20).map(d => ({
      ...d,
      abaya: abayas.find(a => a.id === d.abayaId)
    }));

    res.json(result);
  } catch (error) {
    console.error('Get declining interest error:', error);
    res.status(500).json({ error: 'Failed to get declining interest' });
  }
});

router.get('/sales-by-emirate', async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { paymentStatus: 'paid' },
      include: {
        shippingAddress: { select: { emirate: true, country: true } }
      }
    });

    const byEmirate: Record<string, { count: number; total: number }> = {};

    orders.forEach(order => {
      const location = order.shippingAddress.emirate || order.shippingAddress.country;
      if (!byEmirate[location]) {
        byEmirate[location] = { count: 0, total: 0 };
      }
      byEmirate[location].count++;
      byEmirate[location].total += order.total;
    });

    const result = Object.entries(byEmirate)
      .map(([location, data]) => ({ location, ...data }))
      .sort((a, b) => b.total - a.total);

    res.json(result);
  } catch (error) {
    console.error('Get sales by emirate error:', error);
    res.status(500).json({ error: 'Failed to get sales by emirate' });
  }
});

export default router;
