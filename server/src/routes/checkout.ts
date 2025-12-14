import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { ziinaService } from '../services/ziinaService';
import { emailService } from '../services/emailService';

const router = Router();

const FRONTEND_URL = process.env.REPLIT_DEV_DOMAIN
  ? `https://${process.env.REPLIT_DEV_DOMAIN}`
  : 'http://localhost:5000';

interface AddressInput {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  emirate: string;
  country: string;
  postalCode?: string;
}

interface CartItemInput {
  abayaId: string;
  quantity?: number;
  isCustom?: boolean;
  customSize?: string;
  customNotes?: string;
  selectedColor?: string;
}

router.post('/create-payment', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { test = false, shippingAddress, billingAddress, cartItems } = req.body as {
      test?: boolean;
      shippingAddress?: AddressInput;
      billingAddress?: AddressInput;
      cartItems?: CartItemInput[];
    };

    let items: any[] = [];
    let subtotal = 0;

    if (cartItems && cartItems.length > 0) {
      const abayaIds = cartItems.map(item => item.abayaId);
      const abayas = await prisma.abaya.findMany({
        where: { id: { in: abayaIds } }
      });

      const abayaMap = new Map(abayas.map(a => [a.id, a]));

      for (const cartItem of cartItems) {
        const abaya = abayaMap.get(cartItem.abayaId);
        if (abaya) {
          const quantity = cartItem.quantity || 1;
          items.push({
            abayaId: cartItem.abayaId,
            abaya,
            quantity,
            price: abaya.price,
            isCustom: cartItem.isCustom || false,
            customSize: cartItem.customSize,
            customNotes: cartItem.customNotes,
            selectedColor: cartItem.selectedColor
          });
          subtotal += abaya.price * quantity;
        }
      }
    } else {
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

      if (cart && cart.items.length > 0) {
        items = cart.items.map(item => ({
          abayaId: item.abayaId,
          abaya: item.abaya,
          quantity: item.quantity,
          price: item.abaya.price,
          isCustom: item.isCustom,
          customSize: item.customSize,
          customNotes: item.customNotes,
          selectedColor: item.selectedColor
        }));
        subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      }
    }

    if (items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    const amountInFils = Math.round(subtotal * 100);

    if (amountInFils < 200) {
      return res.status(400).json({ error: 'Minimum order amount is AED 2' });
    }

    let shippingAddressId: string | undefined;

    if (shippingAddress) {
      const savedAddress = await prisma.shippingAddress.create({
        data: {
          userId,
          name: shippingAddress.name,
          phone: shippingAddress.phone,
          address: shippingAddress.address,
          city: shippingAddress.city,
          emirate: shippingAddress.emirate,
          country: shippingAddress.country,
          postalCode: shippingAddress.postalCode || '',
          isDefault: false,
        }
      });
      shippingAddressId = savedAddress.id;
    }

    const order = await prisma.order.create({
      data: {
        userId,
        subtotal: subtotal,
        shippingFee: 0,
        total: subtotal,
        orderStatus: 'pending',
        paymentStatus: 'pending',
        shippingAddressId,
        customerEmail: shippingAddress?.email,
        billingAddress: billingAddress ? JSON.stringify(billingAddress) : undefined,
        items: {
          create: items.map(item => ({
            abayaId: item.abayaId,
            quantity: item.quantity,
            price: item.price,
            isCustom: item.isCustom,
            customSize: item.customSize,
            customNotes: item.customNotes,
            selectedColor: item.selectedColor
          }))
        }
      }
    });

    const orderNumber = 1100 + order.orderNumber;
    const itemNames = items.map(item => item.abaya.name).join(', ');
    const message = `THE LAMORAH Order #${orderNumber} - ${itemNames}`;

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
      orderNumber,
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
      where: { id: orderId, userId },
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
        shippingAddress: true,
        user: true
      }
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

      const customerEmail = order.customerEmail || order.user?.email;
      const orderNumber = 1100 + order.orderNumber;
      
      if (customerEmail && order.shippingAddress) {
        let billingAddr = undefined;
        if (order.billingAddress) {
          try {
            billingAddr = JSON.parse(order.billingAddress as string);
          } catch (e) {
            console.error('Failed to parse billing address:', e);
          }
        }

        await emailService.sendOrderConfirmation({
          orderId: String(orderNumber),
          customerEmail,
          customerName: order.shippingAddress.name,
          items: order.items.map(item => ({
            abaya: {
              name: item.abaya.name,
              price: item.abaya.price,
              images: item.abaya.images?.map(img => ({ url: img.url }))
            },
            quantity: item.quantity,
            price: item.price,
            selectedColor: item.selectedColor || undefined,
            isCustom: item.isCustom,
            customSize: item.customSize || undefined
          })),
          subtotal: order.subtotal,
          shippingFee: order.shippingFee,
          total: order.total,
          shippingAddress: {
            name: order.shippingAddress.name,
            phone: order.shippingAddress.phone,
            address: order.shippingAddress.address,
            city: order.shippingAddress.city,
            emirate: order.shippingAddress.emirate || undefined,
            country: order.shippingAddress.country,
            postalCode: order.shippingAddress.postalCode || undefined
          },
          billingAddress: billingAddr,
          orderDate: order.createdAt
        });
      }

      return res.json({
        success: true,
        status: 'succeeded',
        orderId: order.id,
        orderNumber,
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
        },
        shippingAddress: true
      }
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({
      ...order,
      displayOrderNumber: 1100 + order.orderNumber
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Failed to get order' });
  }
});

export default router;
