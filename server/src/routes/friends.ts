import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { sendWhatsAppMessage } from '../services/twilioService';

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
      opinionRequest: {
        ...opinionRequest,
        responseLink: `/opinion/${opinionRequest.token}`
      },
      notificationSent: friend.isUser
    });
  } catch (error) {
    console.error('Request opinion error:', error);
    res.status(500).json({ error: 'Failed to request opinion' });
  }
});

router.post('/opinion-request', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { friendName, friendPhone, abayaId, message } = req.body;

    if (!friendPhone || !abayaId) {
      return res.status(400).json({ error: 'Phone number and abaya are required' });
    }

    const abaya = await prisma.abaya.findUnique({ where: { id: abayaId } });
    if (!abaya) {
      return res.status(404).json({ error: 'Abaya not found' });
    }

    let friendUser = await prisma.user.findUnique({ where: { phone: friendPhone } });
    
    if (!friendUser) {
      friendUser = await prisma.user.create({
        data: {
          phone: friendPhone,
          name: friendName || 'Friend'
        }
      });
    }

    let friend = await prisma.friend.findUnique({
      where: { userId_friendId: { userId, friendId: friendUser.id } }
    });

    if (!friend) {
      friend = await prisma.friend.create({
        data: {
          userId,
          friendId: friendUser.id,
          phone: friendPhone,
          name: friendName || friendUser.name,
          isUser: false
        }
      });
    }

    const opinionRequest = await prisma.opinionRequest.create({
      data: {
        requesterId: userId,
        friendId: friendUser.id,
        abayaId,
        message
      }
    });

    await prisma.behaviorEvent.create({
      data: {
        userId,
        abayaId,
        eventType: 'opinion_request',
        metadata: { friendId: friendUser.id, opinionRequestId: opinionRequest.id, friendPhone }
      }
    });

    const baseUrl = process.env.APP_URL || 'https://thelamorah.com';
    const smsLink = `${baseUrl}/opinion/${opinionRequest.token}`;

    const requester = await prisma.user.findUnique({ where: { id: userId } });
    const requesterName = requester?.name || 'Someone';
    
    const whatsappMessage = message 
      ? `Hi ${friendName || 'there'}! ${requesterName} would like your opinion on an abaya from THE LAMORAH.\n\nTheir message: "${message}"\n\nTap here to share your thoughts: ${smsLink}`
      : `Hi ${friendName || 'there'}! ${requesterName} would like your opinion on an abaya from THE LAMORAH.\n\nTap here to share your thoughts: ${smsLink}`;

    const messageSent = await sendWhatsAppMessage(friendPhone, whatsappMessage);

    res.json({
      success: true,
      opinionRequest: {
        id: opinionRequest.id,
        token: opinionRequest.token,
        responseLink: smsLink
      },
      smsLink,
      messageSent,
      message: messageSent 
        ? `Opinion request sent to ${friendName || friendPhone} via WhatsApp!`
        : `Opinion request saved! WhatsApp delivery pending.`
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

router.get('/opinion/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const opinionRequest = await prisma.opinionRequest.findUnique({
      where: { token },
      include: {
        requester: {
          select: { name: true }
        },
        abaya: {
          include: {
            images: {
              where: { isPrimary: true },
              take: 1
            }
          }
        }
      }
    });

    if (!opinionRequest) {
      return res.status(404).json({ error: 'Opinion request not found' });
    }

    res.json({
      id: opinionRequest.id,
      requesterName: opinionRequest.requester.name || 'A friend',
      message: opinionRequest.message,
      status: opinionRequest.status,
      response: opinionRequest.response,
      abaya: {
        id: opinionRequest.abaya.id,
        name: opinionRequest.abaya.name,
        brand: opinionRequest.abaya.brand,
        price: opinionRequest.abaya.price,
        fabric: opinionRequest.abaya.fabric,
        category: opinionRequest.abaya.category,
        description: opinionRequest.abaya.description,
        image: opinionRequest.abaya.images[0]?.url || null
      }
    });
  } catch (error) {
    console.error('Get opinion request error:', error);
    res.status(500).json({ error: 'Failed to get opinion request' });
  }
});

router.post('/opinion/:token/respond', async (req, res) => {
  try {
    const { token } = req.params;
    const { response } = req.body;

    const validResponses = ['Love it', 'Not sure', 'Try something else'];
    if (!response || !validResponses.includes(response)) {
      return res.status(400).json({ 
        error: 'Invalid response. Must be one of: Love it, Not sure, Try something else' 
      });
    }

    const opinionRequest = await prisma.opinionRequest.findUnique({
      where: { token }
    });

    if (!opinionRequest) {
      return res.status(404).json({ error: 'Opinion request not found' });
    }

    if (opinionRequest.status === 'responded') {
      return res.status(400).json({ error: 'You have already responded to this request' });
    }

    const updated = await prisma.opinionRequest.update({
      where: { token },
      data: {
        response,
        status: 'responded'
      }
    });

    await prisma.behaviorEvent.create({
      data: {
        userId: opinionRequest.requesterId,
        abayaId: opinionRequest.abayaId,
        eventType: 'opinion_received',
        metadata: { 
          friendId: opinionRequest.friendId, 
          opinionRequestId: opinionRequest.id,
          response 
        }
      }
    });

    res.json({ 
      success: true, 
      message: 'Your opinion has been shared!',
      response: updated.response 
    });
  } catch (error) {
    console.error('Respond to opinion error:', error);
    res.status(500).json({ error: 'Failed to respond' });
  }
});

export default router;
