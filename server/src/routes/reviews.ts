import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/abaya/:abayaId', async (req, res) => {
  try {
    const { abayaId } = req.params;

    const reviews = await prisma.review.findMany({
      where: {
        abayaId,
        status: 'approved'
      },
      include: {
        user: {
          select: { name: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    res.json({
      reviews,
      averageRating: Math.round(avgRating * 10) / 10,
      totalReviews: reviews.length
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Failed to get reviews' });
  }
});

router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { abayaId, orderId, rating, title, content } = req.body;

    if (!abayaId || !rating || !content) {
      return res.status(400).json({ error: 'Abaya ID, rating, and content are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    if (orderId) {
      const order = await prisma.order.findFirst({
        where: {
          id: orderId,
          userId,
          items: {
            some: { abayaId }
          }
        }
      });

      if (!order) {
        return res.status(400).json({ error: 'You can only review purchased items' });
      }
    }

    const existingReview = await prisma.review.findFirst({
      where: { userId, abayaId }
    });

    if (existingReview) {
      return res.status(400).json({ error: 'You have already reviewed this item' });
    }

    const review = await prisma.review.create({
      data: {
        userId,
        abayaId,
        orderId,
        rating,
        title,
        content,
        status: 'pending'
      }
    });

    res.json(review);
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Failed to create review' });
  }
});

router.get('/my', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const reviews = await prisma.review.findMany({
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

    res.json(reviews);
  } catch (error) {
    console.error('Get my reviews error:', error);
    res.status(500).json({ error: 'Failed to get reviews' });
  }
});

router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const review = await prisma.review.findFirst({
      where: { id, userId }
    });

    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    if (review.status === 'approved') {
      return res.status(400).json({ error: 'Cannot delete approved reviews' });
    }

    await prisma.review.delete({
      where: { id }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

export default router;
