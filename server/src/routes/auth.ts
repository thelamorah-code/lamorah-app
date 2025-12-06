import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma';
import { generateToken, authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { phone, email, password, name, emirate } = req.body;

    if (!phone && !email) {
      return res.status(400).json({ error: 'Phone or email required' });
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: phone || undefined },
          { email: email || undefined }
        ]
      }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const passwordHash = password ? await bcrypt.hash(password, 10) : null;

    const user = await prisma.user.create({
      data: {
        phone,
        email,
        passwordHash,
        name,
        emirate,
        hasCompletedOnboarding: true
      }
    });

    const token = generateToken(user.id, user.isAdmin);

    res.json({
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        emirate: user.emirate,
        isAdmin: user.isAdmin
      },
      token
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { phone, email, password } = req.body;

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: phone || undefined },
          { email: email || undefined }
        ]
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.passwordHash && password) {
      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
    }

    const token = generateToken(user.id, user.isAdmin);

    res.json({
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        emirate: user.emirate,
        isAdmin: user.isAdmin
      },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/facebook', async (req: Request, res: Response) => {
  try {
    const { facebookId, name, email } = req.body;

    if (!facebookId) {
      return res.status(400).json({ error: 'Facebook ID required' });
    }

    let user = await prisma.user.findUnique({
      where: { facebookId }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          facebookId,
          name,
          email,
          hasCompletedOnboarding: false
        }
      });
    }

    const token = generateToken(user.id, user.isAdmin);

    res.json({
      user: {
        id: user.id,
        facebookId: user.facebookId,
        name: user.name,
        email: user.email,
        emirate: user.emirate,
        isAdmin: user.isAdmin,
        hasCompletedOnboarding: user.hasCompletedOnboarding
      },
      token
    });
  } catch (error) {
    console.error('Facebook login error:', error);
    res.status(500).json({ error: 'Facebook login failed' });
  }
});

router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user.id,
      phone: user.phone,
      email: user.email,
      name: user.name,
      emirate: user.emirate,
      isAdmin: user.isAdmin,
      notificationsEnabled: user.notificationsEnabled,
      hasSeenTutorial: user.hasSeenTutorial,
      hasCompletedOnboarding: user.hasCompletedOnboarding
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

export default router;
