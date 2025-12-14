import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { ziinaService } from '../services/ziinaService';

const router = Router();

const FRONTEND_URL = process.env.REPLIT_DEV_DOMAIN
  ? `https://${process.env.REPLIT_DEV_DOMAIN}`
  : 'http://localhost:5000';

router.post('/create-payment', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { test = false } = req.body;

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            abaya: true
          }
        }
      }
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    const subtotal = cart.items.reduce((sum, item) => sum + (item.abaya.price * item.quantity), 0);
    const amountInFils = Math.round(subtotal * 100);

    if (amountInFils < 200) {
      return res.status(400).json({ error: 'Minimum order amount is AED 2' });
    }

    const order = await prisma.order.create({
      data: {
        userId,
        subtotal: subtotal,
        shippingFee: 0,
        total: subtotal,
        orderStatus: 'pending',
        paymentStatus: 'pending',
        items: {
          create: cart.items.map(item => ({
            abayaId: item.abayaId,
            quantity: item.quantity,
            price: item.abaya.price,
            isCustom: item.isCustom,
            customSize: item.customSize,
            customNotes: item.customNotes,
            selectedColor: item.selectedColor
          }))
        }
      }
    });

    const itemNames = cart.items.map(item => item.abaya.name).join(', ');
    const message = `THE LAMORAH Order #${order.id.slice(0, 8)} - ${itemNames}`;

    const paymentIntent = await ziinaService.createPaymentIntent({
      amount: amountInFils,
      currencyCode: 'AED',
      successUrl: `${FRONTEND_URL}/?payment_status=success&order_id=${order.id}&payment_id={PAYMENT_INTENT_ID}`,
      cancelUrl: `${FRONTEND_URL}/?payment_status=cancelled&order_id=${order.id}`,
      message,
      test
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { 
        ziinaPaymentIntentId: paymentIntent.id 
      }
    });

    res.json({
      orderId: order.id,
      paymentIntentId: paymentIntent.id,
      redirectUrl: paymentIntent.redirect_url,
      amount: subtotal,
      status: paymentIntent.status
    });
  } catch (error: any) {
    console.error('Create payment error:', error);
    res.status(500).json({ error: error.message || 'Failed to create payment' });
  }
});

router.get('/verify-payment/:orderId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { orderId } = req.params;

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId }
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (!order.ziinaPaymentIntentId) {
      return res.status(400).json({ error: 'No payment intent for this order' });
    }

    const paymentIntent = await ziinaService.getPaymentIntent(order.ziinaPaymentIntentId);

    if (paymentIntent.status === 'succeeded') {
      await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'paid',
          orderStatus: 'confirmed'
        }
      });

      await prisma.cartItem.deleteMany({
        where: { 
          cart: { userId } 
        }
      });

      return res.json({
        success: true,
        status: 'succeeded',
        orderId: order.id,
        message: 'Payment successful! Your order is confirmed.'
      });
    } else if (paymentIntent.status === 'failed') {
      await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'failed',
          orderStatus: 'cancelled'
        }
      });

      return res.json({
        success: false,
        status: 'failed',
        error: paymentIntent.latest_error?.message || 'Payment failed'
      });
    }

    res.json({
      success: false,
      status: paymentIntent.status,
      message: 'Payment is still processing'
    });
  } catch (error: any) {
    console.error('Verify payment error:', error);
    res.status(500).json({ error: error.message || 'Failed to verify payment' });
  }
});

router.get('/order/:orderId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { orderId } = req.params;

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId },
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
        }
      }
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Failed to get order' });
  }
});

export default router;
