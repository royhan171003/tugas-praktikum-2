import express from 'express';
import { PrismaClient } from '../generated/prisma/client.js';

const router = express.Router();
const prisma = new PrismaClient();

// Helper convert BigInt ke string
const safeBigInt = (obj) => {
  if (Array.isArray(obj)) return obj.map(safeBigInt);
  else if (obj && typeof obj === 'object') {
    const res = {};
    for (const key in obj) {
      const val = obj[key];
      if (typeof val === 'bigint') res[key] = val.toString();
      else res[key] = safeBigInt(val);
    }
    return res;
  }
  return obj;
};

// 🔹 CREATE Detail Order (hanya isi order yang sudah ada)
router.post("/", async (req, res) => {
  try {
    const { order_id, product_id, price, quantity } = req.body;

    if (!order_id || !product_id || price == null || quantity == null) {
      return res.status(400).json({
        status: false,
        message: "Field order_id, product_id, price, dan quantity wajib diisi",
      });
    }

    // Cek order
    const order = await prisma.orders.findUnique({ where: { id: BigInt(order_id) } });
    if (!order) return res.status(404).json({ status: false, message: "Order tidak ditemukan" });

    // Cek product
    const product = await prisma.products.findUnique({ where: { id: Number(product_id) } });
    if (!product) return res.status(404).json({ status: false, message: "Product tidak ditemukan" });

    const sub_total = price * quantity;

    // Simpan detail order
    const newDetail = await prisma.detail_orders.create({
      data: {
        order_id: BigInt(order_id),
        product_id: Number(product_id),
        price: Number(price),
        quantity: Number(quantity),
        sub_total,
      },
    });

    // Update order terkait (desc + total)
    const details = await prisma.detail_orders.findMany({ where: { order_id: BigInt(order_id) } });

    const productNames = await Promise.all(details.map(async d => {
      const p = await prisma.products.findUnique({ where: { id: Number(d.product_id) } });
      return p ? p.name : '';
    }));

    const totalSum = details.reduce((sum, d) => sum + d.sub_total, 0);

    await prisma.orders.update({
      where: { id: BigInt(order_id) },
      data: {
        desc: productNames.join(", "),
        total: totalSum,
        discount: order.voucher_id ? order.discount : 0
      }
    });

    res.status(201).json({
      status: true,
      message: "Detail order berhasil ditambahkan dan order diperbarui",
      data: newDetail,
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// READ, UPDATE, DELETE detail bisa tetap sama seperti sebelumnya
// 🔹 GET All Detail Orders
router.get("/", async (req, res) => {
  try {
    let { page = 1, limit = 10, order_id } = req.query;
    page = Number(page);
    limit = Number(limit);
    const skip = (page - 1) * limit;

    const whereClause = order_id ? { order_id: BigInt(order_id) } : {};

    const details = await prisma.detail_orders.findMany({
      where: whereClause,
      skip,
      take: limit,
      orderBy: { id: 'asc' },
    });

    if (details.length === 0)
      return res.status(404).json({ status: false, message: "Tidak ada detail order ditemukan" });

    const totalDetails = await prisma.detail_orders.count({ where: whereClause });

    res.json({
      status: true,
      page,
      limit,
      total: totalDetails,
      totalPages: Math.ceil(totalDetails / limit),
      data: safeBigInt(details),
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 GET Detail Order by ID
router.get("/:id", async (req, res) => {
  try {
    const detail = await prisma.detail_orders.findUnique({
      where: { id: BigInt(req.params.id) },
    });

    if (!detail)
      return res.status(404).json({ status: false, message: "Detail order tidak ditemukan" });

    res.json({ status: true, data: safeBigInt(detail) });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

export default router;