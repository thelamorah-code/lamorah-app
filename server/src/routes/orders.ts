import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const orders = await prisma.order.findMany({
      where: { userId },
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
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(orders);
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Failed to get orders' });
  }
});

router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const order = await prisma.order.findFirst({
      where: { id, userId },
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
        shippingAddress: true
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

router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { shippingAddressId, items, notes } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Order must have at least one item' });
    }

    let subtotal = 0;
    const orderItems: any[] = [];

    for (const item of items) {
      const abaya = await prisma.abaya.findUnique({
        where: { id: item.abayaId }
      });

      if (!abaya) {
        return res.status(400).json({ error: `Abaya ${item.abayaId} not found` });
      }

      subtotal += abaya.price * item.quantity;
      orderItems.push({
        abayaId: item.abayaId,
        quantity: item.quantity,
        price: abaya.price,
        isCustom: item.isCustom || false,
        customSize: item.customSize,
        customNotes: item.customNotes,
        selectedColor: item.selectedColor
      });
    }

    const address = await prisma.shippingAddress.findUnique({
      where: { id: shippingAddressId }
    });

    if (!address) {
      return res.status(400).json({ error: 'Shipping address not found' });
    }

    const shippingFee = await prisma.shippingFee.findFirst({
      where: {
        country: address.country,
        isDefault: true
      }
    });

    const fee = shippingFee?.fee || 25;
    const total = subtotal + fee;

    const order = await prisma.order.create({
      data: {
        userId,
        shippingAddressId,
        subtotal,
        shippingFee: fee,
        total,
        notes,
        items: {
          create: orderItems
        }
      },
      include: {
        items: {
          include: {
            abaya: true
          }
        },
        shippingAddress: true
      }
    });

    for (const item of orderItems) {
      await prisma.abaya.update({
        where: { id: item.abayaId },
        data: { purchases: { increment: item.quantity } }
      });

      await prisma.behaviorEvent.create({
        data: {
          userId,
          abayaId: item.abayaId,
          eventType: 'purchase',
          metadata: { quantity: item.quantity, orderId: order.id }
        }
      });
    }

    res.json(order);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

router.get('/addresses/list', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const addresses = await prisma.shippingAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    });

    res.json(addresses);
  } catch (error) {
    console.error('Get addresses error:', error);
    res.status(500).json({ error: 'Failed to get addresses' });
  }
});

router.post('/addresses', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { name, phone, address, city, emirate, country, postalCode, isDefault } = req.body;

    if (isDefault) {
      await prisma.shippingAddress.updateMany({
        where: { userId },
        data: { isDefault: false }
      });
    }

    const newAddress = await prisma.shippingAddress.create({
      data: {
        userId,
        name,
        phone,
        address,
        city,
        emirate,
        country,
        postalCode,
        isDefault: isDefault || false
      }
    });

    res.json(newAddress);
  } catch (error) {
    console.error('Create address error:', error);
    res.status(500).json({ error: 'Failed to create address' });
  }
});

router.get('/shipping/calculate', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { country, emirate } = req.query;

    let shippingFee = await prisma.shippingFee.findFirst({
      where: {
        country: country as string,
        emirate: emirate as string || null
      }
    });

    if (!shippingFee) {
      shippingFee = await prisma.shippingFee.findFirst({
        where: {
          country: country as string,
          isDefault: true
        }
      });
    }

    if (!shippingFee) {
      shippingFee = await prisma.shippingFee.findFirst({
        where: { isDefault: true }
      });
    }

    res.json({ fee: shippingFee?.fee || 25 });
  } catch (error) {
    console.error('Calculate shipping error:', error);
    res.status(500).json({ error: 'Failed to calculate shipping' });
  }
});

export default router;
