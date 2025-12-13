import { Router, Response, Request } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { sendSMS } from '../services/twilioService';

const router = Router();

router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { 
      abayaId, 
      recipientName, 
      recipientPhone, 
      message, 
      notifyNow,
      stripeSessionId,
      stripePaymentId
    } = req.body;

    if (!abayaId || !recipientName || !recipientPhone) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const abaya = await prisma.abaya.findUnique({
      where: { id: abayaId }
    });

    if (!abaya) {
      return res.status(404).json({ error: 'Abaya not found' });
    }

    const order = await prisma.order.create({
      data: {
        userId,
        subtotal: abaya.price,
        shippingFee: 0,
        total: abaya.price,
        paymentStatus: stripePaymentId ? 'paid' : 'pending',
        orderStatus: 'awaiting_measurements',
        stripeSessionId,
        stripePaymentId,
        isGift: true,
        items: {
          create: [{
            abayaId,
            quantity: 1,
            price: abaya.price,
            isCustom: true
          }]
        },
        giftDetails: {
          create: {
            recipientName,
            recipientPhone,
            message,
            notifyNow: notifyNow ?? true
          }
        }
      },
      include: {
        items: {
          include: {
            abaya: {
              include: {
                images: true
              }
            }
          }
        },
        giftDetails: true
      }
    });

    await prisma.abaya.update({
      where: { id: abayaId },
      data: { gifts: { increment: 1 } }
    });

    await prisma.behaviorEvent.create({
      data: {
        userId,
        abayaId,
        eventType: 'gift',
        metadata: { orderId: order.id, recipientPhone }
      }
    });

    const baseUrl = process.env.APP_URL || 'https://thelamorah.com';
    const sizingUrl = `${baseUrl}/gift/sizing/${order.giftDetails?.sizingToken}`;

    if (notifyNow !== false) {
      const sender = await prisma.user.findUnique({ where: { id: userId } });
      const senderName = sender?.name || 'Someone special';
      
      const smsMessage = message 
        ? `Hi ${recipientName}! ${senderName} has sent you a gift from THE LAMORAH!\n\nTheir message: "${message}"\n\nPlease submit your measurements here: ${sizingUrl}`
        : `Hi ${recipientName}! ${senderName} has sent you a gift from THE LAMORAH!\n\nPlease submit your measurements here: ${sizingUrl}`;
      
      await sendSMS(recipientPhone, smsMessage);
    }

    res.json({
      order,
      sizingUrl
    });
  } catch (error) {
    console.error('Create gift order error:', error);
    res.status(500).json({ error: 'Failed to create gift order' });
  }
});

router.get('/sizing/:token', async (req: Request, res: Response) => {
  try {
    const { token } = req.params;

    const giftOrder = await prisma.giftOrder.findUnique({
      where: { sizingToken: token },
      include: {
        order: true
      }
    });

    if (!giftOrder) {
      return res.status(404).json({ error: 'Gift order not found' });
    }

    if (giftOrder.sizingSubmitted) {
      return res.json({ 
        submitted: true,
        message: 'Measurements already submitted'
      });
    }

    res.json({
      recipientName: giftOrder.recipientName,
      submitted: false,
      orderId: giftOrder.orderId
    });
  } catch (error) {
    console.error('Get sizing info error:', error);
    res.status(500).json({ error: 'Failed to get sizing information' });
  }
});

router.post('/sizing/:token', async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const { height, bust, shoulder, sleeve, length, notes, photoUrl } = req.body;

    const giftOrder = await prisma.giftOrder.findUnique({
      where: { sizingToken: token },
      include: {
        order: {
          include: {
            user: true
          }
        }
      }
    });

    if (!giftOrder) {
      return res.status(404).json({ error: 'Gift order not found' });
    }

    if (giftOrder.sizingSubmitted) {
      return res.status(400).json({ error: 'Measurements already submitted' });
    }

    await prisma.recipientMeasurements.create({
      data: {
        giftOrderId: giftOrder.id,
        height: height ? parseFloat(height) : null,
        bust: bust ? parseFloat(bust) : null,
        shoulder: shoulder ? parseFloat(shoulder) : null,
        sleeve: sleeve ? parseFloat(sleeve) : null,
        length: length ? parseFloat(length) : null,
        notes,
        photoUrl
      }
    });

    await prisma.giftOrder.update({
      where: { id: giftOrder.id },
      data: {
        sizingSubmitted: true,
        sizingSubmittedAt: new Date()
      }
    });

    await prisma.order.update({
      where: { id: giftOrder.orderId },
      data: { orderStatus: 'ready_for_processing' }
    });

    // Notify sender that measurements have been submitted
    const senderPhone = giftOrder.order.user.phone;
    if (senderPhone) {
      const baseUrl = process.env.APP_URL || 'https://thelamorah.com';
      const paymentUrl = `${baseUrl}/gift/pay/${giftOrder.orderId}`;
      
      const senderMessage = `Great news! ${giftOrder.recipientName} has submitted their measurements for your THE LAMORAH gift.\n\nComplete your purchase now: ${paymentUrl}`;
      
      const smsSent = await sendSMS(senderPhone, senderMessage);
      
      if (smsSent) {
        await prisma.giftOrder.update({
          where: { id: giftOrder.id },
          data: { buyerNotified: true }
        });
        console.log(`[GIFT] Buyer notified successfully for order ${giftOrder.id}`);
      } else {
        console.error(`[GIFT] Failed to send SMS notification to buyer for order ${giftOrder.id}, phone: ${senderPhone}`);
      }
    } else {
      console.warn(`[GIFT] No phone number available for sender of order ${giftOrder.id}, cannot send notification`);
    }

    res.json({ 
      success: true,
      message: 'Measurements submitted successfully'
    });
  } catch (error) {
    console.error('Submit sizing error:', error);
    res.status(500).json({ error: 'Failed to submit measurements' });
  }
});

router.get('/my-gifts', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const orders = await prisma.order.findMany({
      where: { 
        userId,
        isGift: true
      },
      include: {
        items: {
          include: {
            abaya: {
              include: {
                images: {
                  where: { isPrimary: true }
                }
              }
            }
          }
        },
        giftDetails: {
          include: {
            measurements: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(orders);
  } catch (error) {
    console.error('Get gift orders error:', error);
    res.status(500).json({ error: 'Failed to get gift orders' });
  }
});

export default router;
