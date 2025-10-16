import express from 'express';
import { PrismaClient } from '../generated/prisma/client.js';

const router = express.Router();
const prisma = new PrismaClient();

// 🔹 CREATE Rating
router.post("/", async (req, res) => {
  try {
    const { user_id, product_id, rating } = req.body;

    if (!user_id || !product_id || rating == null) {
      return res.status(400).json({
        status: false,
        message: "Field user_id, product_id, dan rating wajib diisi",
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        status: false,
        message: "Rating harus antara 1 sampai 5",
      });
    }

    // Cek user dan product exist
    const user = await prisma.users.findUnique({ where: { id: Number(user_id) } });
    if (!user) return res.status(404).json({ status: false, message: "User tidak ditemukan" });

    const product = await prisma.products.findUnique({ where: { id: Number(product_id) } });
    if (!product) return res.status(404).json({ status: false, message: "Product tidak ditemukan" });

    const newRating = await prisma.ratings.create({
      data: {
        user_id: Number(user_id),
        product_id: Number(product_id),
        rating: Number(rating),
      },
    });

    res.status(201).json({
      status: true,
      message: "Rating berhasil ditambahkan",
      data: newRating,
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ All Ratings dengan Pagination & Search
router.get("/", async (req, res) => {
  try {
    let { page = 1, limit = 10, search } = req.query;
    page = Number(page);
    limit = Number(limit);
    const skip = (page - 1) * limit;

    // Build kondisi where hanya jika search ada
    const where = {};
    if (search) {
      const searchNumber = Number(search);
      where.OR = [
        { user_id: searchNumber },
        { product_id: searchNumber },
      ];
    }

    const ratings = await prisma.ratings.findMany({
      where,
      skip,
      take: limit,
      orderBy: { id: 'asc' },
    });

    if (!ratings || ratings.length === 0) {
      return res.status(404).json({ status: false, message: "Tidak ada rating ditemukan" });
    }

    const totalRatings = await prisma.ratings.count({ where });

    res.json({
      status: true,
      page,
      limit,
      total: totalRatings,
      totalPages: Math.ceil(totalRatings / limit),
      data: ratings,
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ Rating by ID
router.get("/:id", async (req, res) => {
  try {
    const rating = await prisma.ratings.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!rating) return res.status(404).json({ status: false, message: "Rating tidak ditemukan" });

    res.json({ status: true, data: rating });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 UPDATE Rating
router.put("/:id", async (req, res) => {
  try {
    const { rating } = req.body;

    const existingRating = await prisma.ratings.findUnique({
      where: { id: Number(req.params.id) },
    });
    if (!existingRating) return res.status(404).json({ status: false, message: "Rating tidak ditemukan" });

    if (rating !== undefined && (rating < 1 || rating > 5)) {
      return res.status(400).json({
        status: false,
        message: "Rating harus antara 1 sampai 5",
      });
    }

    const updatedRating = await prisma.ratings.update({
      where: { id: Number(req.params.id) },
      data: {
        ...(rating !== undefined && { rating: Number(rating) }),
      },
    });

    res.json({
      status: true,
      message: "Rating berhasil diperbarui",
      data: updatedRating,
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 DELETE Rating
router.delete("/:id", async (req, res) => {
  try {
    const existingRating = await prisma.ratings.findUnique({
      where: { id: Number(req.params.id) },
    });
    if (!existingRating) return res.status(404).json({ status: false, message: "Rating tidak ditemukan" });

    await prisma.ratings.delete({
      where: { id: Number(req.params.id) },
    });

    res.json({ status: true, message: "Rating berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

export default router;
