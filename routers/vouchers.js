import express from 'express';
import { PrismaClient } from '../generated/prisma/client.js';

const router = express.Router();
const prisma = new PrismaClient();

// Helper convert BigInt ke string (jika ada)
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

// 🔹 CREATE Voucher
router.post("/", async (req, res) => {
  try {
    const { name, code, discount, quantity_max, expired_time } = req.body;

    if (!name || !code || discount == null || !quantity_max) {
      return res.status(400).json({
        status: false,
        message: "Field name, code, discount, quantity_max wajib diisi",
      });
    }

    const newVoucher = await prisma.vouchers.create({
      data: {
        name,
        code,
        discount: Number(discount),
        quantity_max: Number(quantity_max),
        expired_time: expired_time ? new Date(expired_time) : null,
        quantity_used: 0,
      },
    });

    res.status(201).json({
      status: true,
      message: "Voucher berhasil dibuat",
      data: newVoucher,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(400).json({
        status: false,
        message: `Field duplikat: ${error.meta.target.join(", ")} sudah digunakan`,
      });
    }
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ All Voucher
router.get("/", async (req, res) => {
  try {
    const vouchers = await prisma.vouchers.findMany({
      orderBy: { id: 'asc' },
    });

    if (!vouchers.length) {
      return res.status(404).json({ status: false, message: "Tidak ada voucher ditemukan" });
    }

    res.json({ status: true, data: safeBigInt(vouchers) });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ Voucher by ID
router.get("/:id", async (req, res) => {
  try {
    const voucher = await prisma.vouchers.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!voucher) return res.status(404).json({ status: false, message: "Voucher tidak ditemukan" });

    res.json({ status: true, data: voucher });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 UPDATE Voucher
router.put("/:id", async (req, res) => {
  try {
    const { name, code, discount, quantity_max, expired_time } = req.body;

    const existingVoucher = await prisma.vouchers.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!existingVoucher) return res.status(404).json({ status: false, message: "Voucher tidak ditemukan" });

    const updatedVoucher = await prisma.vouchers.update({
      where: { id: Number(req.params.id) },
      data: {
        ...(name && { name }),
        ...(code && { code }),
        ...(discount !== undefined && { discount: Number(discount) }),
        ...(quantity_max !== undefined && { quantity_max: Number(quantity_max) }),
        ...(expired_time !== undefined && { expired_time: expired_time ? new Date(expired_time) : null }),
      },
    });

    res.json({ status: true, message: "Voucher berhasil diperbarui", data: updatedVoucher });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(400).json({
        status: false,
        message: `Field duplikat: ${error.meta.target.join(", ")} sudah digunakan`,
      });
    }
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 DELETE Voucher
router.delete("/:id", async (req, res) => {
  try {
    const existingVoucher = await prisma.vouchers.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!existingVoucher) return res.status(404).json({ status: false, message: "Voucher tidak ditemukan" });

    await prisma.vouchers.delete({ where: { id: Number(req.params.id) } });

    res.json({ status: true, message: "Voucher berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

export default router;
