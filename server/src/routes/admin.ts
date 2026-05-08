import { Router, Response } from "express";
import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import prisma from "../utils/prisma";
import {
  authenticateToken,
  requireAdmin,
  AuthRequest,
} from "../middleware/auth";
import { calculateBadges } from "../services/badgeService";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import bulkUploadRouter from "./bulkUpload";

const router = Router();

router.use('/bulk-upload', bulkUploadRouter);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../../uploads"));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const ext = allowedTypes.test(
      path.extname(file.originalname).toLowerCase(),
    );
    const mime = allowedTypes.test(file.mimetype);
    if (ext && mime) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// -----------------------------------------
// ✅ ADMIN LOGIN ROUTE (NO AUTH REQUIRED)
// -----------------------------------------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await prisma.user.findUnique({
      where: { email },
    });

    if (!admin || !admin.isAdmin) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash || "");
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { userId: admin.id, isAdmin: true },
      process.env.JWT_SECRET || "secret",
      { expiresIn: "7d" },
    );

    res.json({ token });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({ error: "Login failed" });
  }
});

// ------------------------------------------------------------
// From this point on → ONLY authenticated admin can access
// ------------------------------------------------------------
router.use(authenticateToken);
router.use(requireAdmin);

// ---------------------- REST OF YOUR ROUTES ----------------------

router.get("/abayas", async (req, res) => {
  try {
    const { active, category, search } = req.query;

    const where: any = {};
    if (active !== undefined) {
      where.isActive = active === "true";
    }
    if (category) {
      where.category = category;
    }
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: "insensitive" } },
        { description: { contains: search as string, mode: "insensitive" } },
      ];
    }

    const abayas = await prisma.abaya.findMany({
      where,
      include: {
        images: { orderBy: { order: "asc" } },
        shippingFees: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(abayas);
  } catch (error) {
    console.error("Admin get abayas error:", error);
    res.status(500).json({ error: "Failed to get abayas" });
  }
});

router.post("/abayas", upload.array("images", 10), async (req: any, res) => {
  try {
    const {
      name,
      brand,
      description,
      material,
      price,
      category,
      availabilityType,
      isActive,
      colors,
      style,
      fabric,
      sizes,
    } = req.body;

    const abaya = await prisma.abaya.create({
      data: {
        name,
        brand: brand || "THE LAMORAH",
        description,
        material,
        price: parseFloat(price),
        category,
        availabilityType: availabilityType || "Both",
        isActive: isActive !== "false",
        colors: colors ? JSON.parse(colors) : [],
        style,
        fabric,
        sizes: sizes ? JSON.parse(sizes) : ["S", "M", "L", "XL"],
      },
    });

    if (req.files && req.files.length > 0) {
      const images = req.files.map((file: any, index: number) => ({
        abayaId: abaya.id,
        url: `/uploads/${file.filename}`,
        isPrimary: index === 0,
        order: index,
      }));

      await prisma.abayaImage.createMany({ data: images });
    }

    const result = await prisma.abaya.findUnique({
      where: { id: abaya.id },
      include: { images: true },
    });

    res.json(result);
  } catch (error) {
    console.error("Admin create abaya error:", error);
    res.status(500).json({ error: "Failed to create abaya" });
  }
});

router.patch(
  "/abayas/:id",
  upload.array("images", 10),
  async (req: any, res) => {
    try {
      const { id } = req.params;
      const {
        name,
        brand,
        description,
        material,
        price,
        category,
        availabilityType,
        isActive,
        colors,
        style,
        fabric,
        sizes,
      } = req.body;

      const updateData: any = {};
      if (name) updateData.name = name;
      if (brand) updateData.brand = brand;
      if (description) updateData.description = description;
      if (material) updateData.material = material;
      if (price) updateData.price = parseFloat(price);
      if (category) updateData.category = category;
      if (availabilityType) updateData.availabilityType = availabilityType;
      if (isActive !== undefined) updateData.isActive = isActive === "true";
      if (colors) updateData.colors = JSON.parse(colors);
      if (style !== undefined) updateData.style = style;
      if (fabric !== undefined) updateData.fabric = fabric;
      if (sizes) updateData.sizes = JSON.parse(sizes);

      await prisma.abaya.update({
        where: { id },
        data: updateData,
      });

      if (req.files && req.files.length > 0) {
        const existingImages = await prisma.abayaImage.count({
          where: { abayaId: id },
        });
        const images = req.files.map((file: any, index: number) => ({
          abayaId: id,
          url: `/uploads/${file.filename}`,
          isPrimary: existingImages === 0 && index === 0,
          order: existingImages + index,
        }));

        await prisma.abayaImage.createMany({ data: images });
      }

      const result = await prisma.abaya.findUnique({
        where: { id },
        include: { images: true, shippingFees: true },
      });

      res.json(result);
    } catch (error) {
      console.error("Admin update abaya error:", error);
      res.status(500).json({ error: "Failed to update abaya" });
    }
  },
);

router.delete("/abayas/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.abaya.delete({ where: { id } });

    res.json({ success: true });
  } catch (error) {
    console.error("Admin delete abaya error:", error);
    res.status(500).json({ error: "Failed to delete abaya" });
  }
});

router.delete("/abayas/:id/images/:imageId", async (req, res) => {
  try {
    const { imageId } = req.params;

    await prisma.abayaImage.delete({ where: { id: imageId } });

    res.json({ success: true });
  } catch (error) {
    console.error("Admin delete image error:", error);
    res.status(500).json({ error: "Failed to delete image" });
  }
});

router.get("/abayas/:id/shipping", async (req, res) => {
  try {
    const { id } = req.params;

    const fees = await prisma.shippingFee.findMany({
      where: { abayaId: id },
      orderBy: { country: "asc" },
    });

    res.json(fees);
  } catch (error) {
    console.error("Admin get product shipping fees error:", error);
    res.status(500).json({ error: "Failed to get shipping fees" });
  }
});

router.post("/abayas/:id/shipping", async (req, res) => {
  try {
    const { id } = req.params;
    const { country, emirate, fee, isDefault } = req.body;

    const shippingFee = await prisma.shippingFee.create({
      data: {
        abayaId: id,
        country,
        emirate,
        fee: parseFloat(fee),
        isDefault: isDefault || false,
      },
    });

    res.json(shippingFee);
  } catch (error) {
    console.error("Admin create shipping fee error:", error);
    res.status(500).json({ error: "Failed to create shipping fee" });
  }
});

router.delete("/abayas/:id/shipping/:feeId", async (req, res) => {
  try {
    const { feeId } = req.params;

    await prisma.shippingFee.delete({ where: { id: feeId } });

    res.json({ success: true });
  } catch (error) {
    console.error("Admin delete product shipping fee error:", error);
    res.status(500).json({ error: "Failed to delete shipping fee" });
  }
});

router.get("/orders", async (req, res) => {
  try {
    const { status, paymentStatus, orderType, customSize } = req.query;

    const where: any = {};
    if (status) where.orderStatus = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (orderType === "gift") where.isGift = true;
    if (orderType === "regular") where.isGift = false;

    if (customSize === "custom") {
      where.items = { some: { isCustom: true } };
    } else if (customSize === "standard") {
      where.items = { none: { isCustom: true } };
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        user: { select: { name: true, email: true, phone: true } },
        items: {
          include: {
            abaya: {
              include: {
                images: { where: { isPrimary: true } },
              },
            },
          },
        },
        shippingAddress: true,
        giftDetails: {
          include: {
            measurements: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(orders);
  } catch (error) {
    console.error("Admin get orders error:", error);
    res.status(500).json({ error: "Failed to get orders" });
  }
});

router.patch("/orders/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { orderStatus, paymentStatus, notes } = req.body;

    const updateData: any = {};
    if (orderStatus) updateData.orderStatus = orderStatus;
    if (paymentStatus) updateData.paymentStatus = paymentStatus;
    if (notes !== undefined) updateData.notes = notes;

    const order = await prisma.order.update({
      where: { id },
      data: updateData,
      include: {
        user: { select: { name: true, email: true } },
        items: { include: { abaya: true } },
        shippingAddress: true,
      },
    });

    res.json(order);
  } catch (error) {
    console.error("Admin update order error:", error);
    res.status(500).json({ error: "Failed to update order" });
  }
});

router.get("/reviews", async (req, res) => {
  try {
    const { status } = req.query;

    const where: any = {};
    if (status) where.status = status;

    const reviews = await prisma.review.findMany({
      where,
      include: {
        user: { select: { name: true, email: true } },
        abaya: {
          include: {
            images: { where: { isPrimary: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(reviews);
  } catch (error) {
    console.error("Admin get reviews error:", error);
    res.status(500).json({ error: "Failed to get reviews" });
  }
});

router.patch("/reviews/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNote } = req.body;

    const review = await prisma.review.update({
      where: { id },
      data: { status, adminNote },
    });

    res.json(review);
  } catch (error) {
    console.error("Admin update review error:", error);
    res.status(500).json({ error: "Failed to update review" });
  }
});

router.post("/badges/calculate", async (req, res) => {
  try {
    const result = await calculateBadges();
    res.json(result);
  } catch (error) {
    console.error("Calculate badges error:", error);
    res.status(500).json({ error: "Failed to calculate badges" });
  }
});

router.get("/users", async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        emirate: true,
        isAdmin: true,
        createdAt: true,
        _count: {
          select: {
            orders: true,
            savedAbayas: true,
            reviews: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(users);
  } catch (error) {
    console.error("Admin get users error:", error);
    res.status(500).json({ error: "Failed to get users" });
  }
});

router.post("/shipping-fees", async (req, res) => {
  try {
    const { country, fee, isDefault } = req.body;

    const shippingFee = await prisma.shippingFee.create({
      data: {
        country,
        fee: parseFloat(fee),
        isDefault: isDefault || false,
      },
    });

    res.json(shippingFee);
  } catch (error) {
    console.error("Admin create global shipping fee error:", error);
    res.status(500).json({ error: "Failed to create shipping fee" });
  }
});

router.get("/shipping-fees", async (req, res) => {
  try {
    const fees = await prisma.shippingFee.findMany({
      where: { abayaId: null },
      orderBy: { country: "asc" },
    });

    res.json(fees);
  } catch (error) {
    console.error("Admin get shipping fees error:", error);
    res.status(500).json({ error: "Failed to get shipping fees" });
  }
});

// ================== CATEGORIES ==================

router.get("/categories", async (req, res) => {
  try {
    let categories = await prisma.category.findMany({
      orderBy: { order: "asc" },
    });

    // Seed default categories if none exist
    if (categories.length === 0) {
      const defaults = [
        { slug: "everyday", name: "Everyday", order: 0 },
        { slug: "occasion", name: "Occasion", order: 1 },
        { slug: "travel", name: "Travel", order: 2 },
        { slug: "couture", name: "Couture", order: 3 },
      ];
      await prisma.category.createMany({ data: defaults });
      categories = await prisma.category.findMany({
        orderBy: { order: "asc" },
      });
    }

    res.json(categories);
  } catch (error) {
    console.error("Admin get categories error:", error);
    res.status(500).json({ error: "Failed to get categories" });
  }
});

router.patch("/categories/:id", upload.single("heroImage"), async (req: any, res) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    const updateData: any = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (isActive !== undefined) updateData.isActive = isActive === "true";
    
    if (req.file) {
      updateData.heroImage = `/uploads/${req.file.filename}`;
    }

    const category = await prisma.category.update({
      where: { id },
      data: updateData,
    });

    res.json(category);
  } catch (error) {
    console.error("Admin update category error:", error);
    res.status(500).json({ error: "Failed to update category" });
  }
});

router.delete("/categories/:id/image", async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.category.update({
      where: { id },
      data: { heroImage: null },
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Admin delete category image error:", error);
    res.status(500).json({ error: "Failed to delete category image" });
  }
});

export default router;
