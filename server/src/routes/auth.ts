import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../utils/prisma";
import {
  generateToken,
  authenticateToken,
  AuthRequest,
} from "../middleware/auth";
import { sendEmailOTP } from "../utils/mailer";

const router = Router();

/**
 * 🔹 REGISTER (still here but not used by the app)
 */
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { phone, email, password, name, emirate } = req.body;

    if (!phone && !email) {
      return res.status(400).json({ error: "Phone or email required" });
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ phone: phone || undefined }, { email: email || undefined }],
      },
    });

    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    const passwordHash = password ? await bcrypt.hash(password, 10) : null;

    const user = await prisma.user.create({
      data: {
        phone,
        email,
        passwordHash,
        name,
        emirate,
        hasCompletedOnboarding: true,
      },
    });

    const token = generateToken(user.id, user.isAdmin);
    res.json({ user, token });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ error: "Registration failed" });
  }
});

/**
 * 🔹 LOGIN (AUTO-CREATE USER)
 */
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { phone, email } = req.body;

    if (!phone && !email) {
      return res.status(400).json({ error: "Phone or email required" });
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ phone: phone || undefined }, { email: email || undefined }],
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          phone,
          email,
          hasCompletedOnboarding: false,
        },
      });
    }

    const token = generateToken(user.id, user.isAdmin);

    res.json({
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        emirate: user.emirate,
        isAdmin: user.isAdmin,
        hasCompletedOnboarding: user.hasCompletedOnboarding,
      },
      token,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Login failed" });
  }
});

/**
 * 🔹 FACEBOOK LOGIN
 */
router.post("/facebook", async (req: Request, res: Response) => {
  try {
    const { facebookId, name, email } = req.body;

    if (!facebookId) {
      return res.status(400).json({ error: "Facebook ID required" });
    }

    let user = await prisma.user.findUnique({
      where: { facebookId },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          facebookId,
          name,
          email,
          hasCompletedOnboarding: false,
        },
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
        hasCompletedOnboarding: user.hasCompletedOnboarding,
      },
      token,
    });
  } catch (error) {
    console.error("Facebook login error:", error);
    res.status(500).json({ error: "Facebook login failed" });
  }
});

/**
 * 🔹 GET CURRENT USER
 */
router.get(
  "/me",
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.userId },
      });

      if (!user) {
        return res.status(404).json({ error: "User not found" });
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
        hasCompletedOnboarding: user.hasCompletedOnboarding,
      });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ error: "Failed to get user" });
    }
  },
);

/* -------------------------------------------------------------------------- */
/*                               🔹 EMAIL OTP                                 */
/* -------------------------------------------------------------------------- */

/**
 * STEP 1: Send OTP to email
 */
router.post("/send-email-otp", async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) return res.status(400).json({ error: "Email required" });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.emailOtp.create({
      data: {
        email,
        code,
        expiresAt,
      },
    });

    await sendEmailOTP(email, code);

    res.json({ success: true, message: "OTP sent to email" });
  } catch (error) {
    console.error("OTP request error:", error);
    res.status(500).json({ error: "Failed to send OTP" });
  }
});

/**
 * STEP 2: Verify OTP + Login / Auto-create user
 */
router.post("/verify-email-otp", async (req: Request, res: Response) => {
  try {
    const { email, code } = req.body;

    if (!email || !code)
      return res.status(400).json({ error: "Email & code required" });

    const record = await prisma.emailOtp.findFirst({
      where: { 
        email, 
        code,
        used: false,
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      return res.status(400).json({ error: "Invalid or expired code" });
    }

    await prisma.emailOtp.update({
      where: { id: record.id },
      data: { used: true }
    });

    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          hasCompletedOnboarding: false,
        },
      });
    }

    const token = generateToken(user.id, user.isAdmin);

    res.json({
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        emirate: user.emirate,
        isAdmin: user.isAdmin,
        hasCompletedOnboarding: user.hasCompletedOnboarding,
      },
      token,
    });
  } catch (error) {
    console.error("OTP verify error:", error);
    res.status(500).json({ error: "OTP verification failed" });
  }
});

export default router;
