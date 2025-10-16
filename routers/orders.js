import express from 'express';
import { PrismaClient } from '../generated/prisma/client.js';

const router = express.Router();
const prisma = new PrismaClient();
const safeBigInt = (obj) => {
  if (Array.isArray(obj)) return obj.map(safeBigInt);
  else if (obj && typeof obj === "object") {
    const res = {};
    for (const key in obj) {
      const val = obj[key];
      if (typeof val === "bigint") res[key] = val.toString();
      else res[key] = safeBigInt(val);
    }
    return res;
  }
  return obj;
};

// 🔹 CREATE Order beserta detail
router.post("/", async (req, res) => {
  try {
    const { order_code, user_id, buyer_id, voucher_id, products } = req.body;

    if (!order_code || !buyer_id || !products || !products.length) {
      return res.status(400).json({ status: false, message: "Order_code, buyer_id, dan products wajib diisi" });
    }

    // Ambil diskon dari voucher jika ada
    let discount = 0;
    if (voucher_id) {
      const voucher = await prisma.vouchers.findUnique({ where: { id: Number(voucher_id) } });
      if (!voucher) return res.status(404).json({ status: false, message: "Voucher tidak ditemukan" });
      discount = voucher.discount || 0;
    }

    // Buat order baru
    const newOrder = await prisma.orders.create({
      data: {
        order_code,
        user: user_id ? { connect: { id: Number(user_id) } } : undefined,
        buyer: { connect: { id: BigInt(buyer_id) } },
        voucher: voucher_id ? { connect: { id: Number(voucher_id) } } : undefined,
        total: 0,
        discount: discount,
        desc: "",
      },
    });

    // ============================================
    // TEMPATKAN KODE DISKON DI SINI
    // Ambil total sub_total dulu tanpa diskon
    const totalBeforeDiscount = products.reduce((sum, p) => sum + p.price * p.quantity, 0);

    // Hitung diskon per item proporsional
    let discountPerItem = 0;
    if (discount > 0) {
      discountPerItem = discount / totalBeforeDiscount;
    }

    // Masukkan detail order dengan diskon
    for (let p of products) {
      const subTotalOriginal = p.price * p.quantity;
      const subTotalAfterDiscount = discount > 0 ? subTotalOriginal - subTotalOriginal * discountPerItem : subTotalOriginal;

      await prisma.detail_orders.create({
        data: {
          order: { connect: { id: newOrder.id } },
          product: { connect: { id: Number(p.product_id) } },
          price: Number(p.price),
          quantity: Number(p.quantity),
          sub_total: subTotalAfterDiscount,
        },
      });
    }

    // Update total order dan desc (nama produk)
    const productNames = products.map(p => p.name).join(", ");
    await prisma.orders.update({
      where: { id: newOrder.id },
      data: {
        total: totalBeforeDiscount - discount,
        desc: productNames,
      },
    });
    // ============================================

    res.status(201).json({
        status: true,
        message: "Order berhasil dibuat beserta detailnya",
        data: safeBigInt(newOrder),
    });

  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 GET All Orders
router.get("/", async (req, res) => {
  try {
    let { page = 1, limit = 10, search = "" } = req.query;
    page = Number(page);
    limit = Number(limit);
    const skip = (page - 1) * limit;

    const orders = await prisma.orders.findMany({
      where: {
        order_code: { contains: search },
      },
      skip,
      take: limit,
      orderBy: { id: 'asc' },
    });

    if (!orders.length)
      return res.status(404).json({ status: false, message: "Tidak ada order ditemukan" });

    const totalOrders = await prisma.orders.count({
      where: { order_code: { contains: search } },
    });

    res.json({
      status: true,
      page,
      limit,
      total: totalOrders,
      totalPages: Math.ceil(totalOrders / limit),
      data: safeBigInt(orders),
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ ORDER by ID
router.get("/:id", async (req, res) => {
  try {
    const order = await prisma.orders.findUnique({
      where: { id: BigInt(req.params.id) },
      include: { details: true },
    });

    if (!order) return res.status(404).json({ status: false, message: "Order tidak ditemukan" });

    res.json({ status: true, data: safeBigInt(order) });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

export default router;
