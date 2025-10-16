import express from 'express';
import { PrismaClient } from '../generated/prisma/client.js';

const router = express.Router();
const prisma = new PrismaClient();

// 🔹 CREATE Product
router.post("/", async (req, res) => {
  try {
    const { product_code, name, image, type, price, desc } = req.body;

    if (!product_code || !name || !type || price == null) {
      return res.status(400).json({
        status: false,
        message: "Field product_code, name, type, dan price wajib diisi",
      });
    }

    const newProduct = await prisma.products.create({
      data: {
        product_code,
        name,
        image: image || null,
        type,
        price: Number(price),
        desc: desc || null,
      },
    });

    res.status(201).json({
      status: true,
      message: "Product berhasil ditambahkan",
      data: newProduct,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({
        status: false,
        message: `Duplicate field: ${error.meta.target.join(', ')} sudah digunakan`,
      });
    }
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ All Products dengan Pagination & Search
router.get("/", async (req, res) => {
  try {
    let { page = 1, limit = 10, search = "" } = req.query;
    page = Number(page);
    limit = Number(limit);
    const skip = (page - 1) * limit;

    const products = await prisma.products.findMany({
      where: {
        OR: [
          { name: { contains: search } },
          { product_code: { contains: search } },
          { type: { contains: search } },
        ],
      },
      skip,
      take: limit,
      orderBy: { id: 'asc' },
    });

    if (products.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Tidak ada produk ditemukan",
      });
    }

    const totalProducts = await prisma.products.count({
      where: {
        OR: [
          { name: { contains: search } },
          { product_code: { contains: search } },
          { type: { contains: search } },
        ],
      },
    });

    res.json({
      status: true,
      page,
      limit,
      total: totalProducts,
      totalPages: Math.ceil(totalProducts / limit),
      data: products,
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ Product by ID
router.get("/:id", async (req, res) => {
  try {
    const product = await prisma.products.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!product) return res.status(404).json({
      status: false,
      message: "Product tidak ditemukan",
    });

    res.json({ status: true, data: product });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 UPDATE Product
router.put("/:id", async (req, res) => {
  try {
    const { product_code, name, image, type, price, desc } = req.body;

    // Cek apakah product ada
    const existingProduct = await prisma.products.findUnique({
      where: { id: Number(req.params.id) },
    });
    if (!existingProduct) return res.status(404).json({
      status: false,
      message: "Product tidak ditemukan",
    });

    const dataToUpdate = {
      ...(product_code && { product_code }),
      ...(name && { name }),
      ...(image !== undefined && { image }),
      ...(type && { type }),
      ...(price !== undefined && { price: Number(price) }),
      ...(desc !== undefined && { desc }),
    };

    const updatedProduct = await prisma.products.update({
      where: { id: Number(req.params.id) },
      data: dataToUpdate,
    });

    res.json({
      status: true,
      message: "Product berhasil diperbarui",
      data: updatedProduct,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({
        status: false,
        message: `Duplicate field: ${error.meta.target.join(', ')} sudah digunakan`,
      });
    }
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 DELETE Product
router.delete("/:id", async (req, res) => {
  try {
    // Cek apakah product ada
    const existingProduct = await prisma.products.findUnique({
      where: { id: Number(req.params.id) },
    });
    if (!existingProduct) return res.status(404).json({
      status: false,
      message: "Product tidak ditemukan",
    });

    await prisma.products.delete({
      where: { id: Number(req.params.id) },
    });

    res.json({ status: true, message: "Product berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

export default router;
