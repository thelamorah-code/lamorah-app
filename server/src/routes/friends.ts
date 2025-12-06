import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const friends = await prisma.friend.findMany({
      where: { userId },
      include: {
        friend: {
          select: { id: true, name: true, phone: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(friends);
  } catch (error) {
    console.error('Get friends error:', error);
    res.status(500).json({ error: 'Failed to get friends' });
  }
});

router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { phone, name } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { phone }
    });

    let friendId: string;
    let isUser = false;

    if (existingUser) {
      if (existingUser.id === userId) {
        return res.status(400).json({ error: 'Cannot add yourself as a friend' });
      }
      friendId = existingUser.id;
      isUser = true;
    } else {
      const placeholderUser = await prisma.user.create({
        data: {
          phone,
          name: name || 'Invited Friend'
        }
      });
      friendId = placeholderUser.id;
    }

    const existingFriend = await prisma.friend.findUnique({
      where: {
        userId_friendId: { userId, friendId }
      }
    });

    if (existingFriend) {
      return res.status(400).json({ error: 'Friend already added' });
    }

    const friend = await prisma.friend.create({
      data: {
        userId,
        friendId,
        phone,
        name: existingUser?.name || name,
        isUser
      }
    });

    res.json({
      ...friend,
      isNewUser: !existingUser,
      inviteLink: !existingUser ? `https://thelamorah.com/invite?ref=${userId}` : null
    });
  } catch (error) {
    console.error('Add friend error:', error);
    res.status(500).json({ error: 'Failed to add friend' });
  }
});

router.delete('/:friendId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { friendId } = req.params;

    await prisma.friend.deleteMany({
      where: { userId, friendId }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Remove friend error:', error);
    res.status(500).json({ error: 'Failed to remove friend' });
  }
});

router.post('/opinion', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { friendId, abayaId, message } = req.body;

    if (!friendId || !abayaId) {
      return res.status(400).json({ error: 'Friend and abaya are required' });
    }

    const friend = await prisma.friend.findFirst({
      where: { userId, friendId }
    });

    if (!friend) {
      return res.status(400).json({ error: 'Friend not found' });
    }

    const opinionRequest = await prisma.opinionRequest.create({
      data: {
        requesterId: userId,
        friendId,
        abayaId,
        message
      }
    });

    await prisma.behaviorEvent.create({
      data: {
        userId,
        abayaId,
        eventType: 'opinion_request',
        metadata: { friendId, opinionRequestId: opinionRequest.id }
      }
    });

    res.json({
      success: true,
      opinionRequest,
      notificationSent: friend.isUser
    });
  } catch (error) {
    console.error('Request opinion error:', error);
    res.status(500).json({ error: 'Failed to request opinion' });
  }
});

router.get('/opinions/received', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const opinions = await prisma.opinionRequest.findMany({
      where: { friendId: userId },
      include: {
        requester: {
          select: { name: true }
        },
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

    res.json(opinions);
  } catch (error) {
    console.error('Get received opinions error:', error);
    res.status(500).json({ error: 'Failed to get opinions' });
  }
});

router.post('/opinions/:id/respond', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { id } = req.params;
    const { response } = req.body;

    const opinion = await prisma.opinionRequest.findFirst({
      where: { id, friendId: userId }
    });

    if (!opinion) {
      return res.status(404).json({ error: 'Opinion request not found' });
    }

    const updated = await prisma.opinionRequest.update({
      where: { id },
      data: {
        response,
        status: 'responded'
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Respond to opinion error:', error);
    res.status(500).json({ error: 'Failed to respond' });
  }
});

export default router;
