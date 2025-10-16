import express from 'express';
import { PrismaClient } from '../generated/prisma/client.js';

const router = express.Router();
const prisma = new PrismaClient();


// Helper untuk convert BigInt dan Date ke string
const safeBigIntAndDate = (obj) => {
  if (Array.isArray(obj)) return obj.map(safeBigIntAndDate);
  else if (obj && typeof obj === 'object') {
    const res = {};
    for (const key in obj) {
      const val = obj[key];
      if (typeof val === 'bigint') res[key] = val.toString();
      else if (val instanceof Date) res[key] = val.toISOString();
      else res[key] = safeBigIntAndDate(val);
    }
    return res;
  }
  return obj;
};

// 🔹 CREATE Pembeli
router.post("/", async (req, res) => {
  try {
    const { phone, username, activation_code, expired } = req.body;

    if (!phone || !username || !activation_code) {
      return res.status(400).json({
        status: false,
        message: "Field phone, username, dan activation_code wajib diisi",
      });
    }

    let expiredDate = null;
    if (expired) {
      expiredDate = new Date(expired);
      if (isNaN(expiredDate.getTime())) {
        return res.status(400).json({
          status: false,
          message: "Field expired harus berupa tanggal yang valid (YYYY-MM-DD atau ISO string)",
        });
      }
    }

    const newPembeli = await prisma.buyers.create({
      data: { phone, username, activation_code, expired: expiredDate },
    });

    res.status(201).json({
      status: true,
      message: "Pembeli berhasil ditambahkan",
      data: safeBigIntAndDate(newPembeli),
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({
        status: false,
        message: `Field duplikat: ${error.meta.target.join(', ')} sudah digunakan`,
      });
    }
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ Semua Pembeli dengan Pagination & Search
router.get("/", async (req, res) => {
  try {
    let { page = 1, limit = 10, search = "" } = req.query;
    page = Number(page);
    limit = Number(limit);
    const skip = (page - 1) * limit;

    const pembelis = await prisma.buyers.findMany({
      where: { OR: [{ username: { contains: search } }, { phone: { contains: search } }] },
      skip,
      take: limit,
      orderBy: { id: 'asc' },
    });

    if (!pembelis.length)
      return res.status(404).json({ status: false, message: "Tidak ada pembeli ditemukan" });

    const totalPembelis = await prisma.buyers.count({
      where: { OR: [{ username: { contains: search } }, { phone: { contains: search } }] },
    });

    res.json({
      status: true,
      page,
      limit,
      total: totalPembelis,
      totalPages: Math.ceil(totalPembelis / limit),
      data: safeBigIntAndDate(pembelis),
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ Pembeli by ID
router.get("/:id", async (req, res) => {
  try {
    const pembeli = await prisma.buyers.findUnique({
      where: { id: BigInt(req.params.id) },
    });

    if (!pembeli) return res.status(404).json({
      status: false,
      message: "Pembeli tidak ditemukan",
    });

    res.json({ status: true, data: safeBigIntAndDate(pembeli) });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 UPDATE Pembeli
router.put("/:id", async (req, res) => {
  try {
    const { phone, username, activation_code, expired } = req.body;

    const existingPembeli = await prisma.buyers.findUnique({
      where: { id: BigInt(req.params.id) },
    });
    if (!existingPembeli) return res.status(404).json({
      status: false,
      message: "Pembeli tidak ditemukan",
    });

    let expiredDate = undefined;
    if (expired !== undefined) {
      expiredDate = expired ? new Date(expired) : null;
      if (expiredDate && isNaN(expiredDate.getTime())) {
        return res.status(400).json({
          status: false,
          message: "Field expired harus berupa tanggal yang valid (YYYY-MM-DD atau ISO string)",
        });
      }
    }

    const dataToUpdate = {
      ...(phone && { phone }),
      ...(username && { username }),
      ...(activation_code && { activation_code }),
      ...(expired !== undefined && { expired: expiredDate }),
    };

    const updatedPembeli = await prisma.buyers.update({
      where: { id: BigInt(req.params.id) },
      data: dataToUpdate,
    });

    res.json({
      status: true,
      message: "Pembeli berhasil diperbarui",
      data: safeBigIntAndDate(updatedPembeli),
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({
        status: false,
        message: `Field duplikat: ${error.meta.target.join(', ')} sudah digunakan`,
      });
    }
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 DELETE Pembeli
router.delete("/:id", async (req, res) => {
  try {
    const existingPembeli = await prisma.buyers.findUnique({
      where: { id: BigInt(req.params.id) },
    });
    if (!existingPembeli) return res.status(404).json({
      status: false,
      message: "Pembeli tidak ditemukan",
    });

    await prisma.buyers.delete({
      where: { id: BigInt(req.params.id) },
    });

    res.json({ status: true, message: "Pembeli berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

export default router;
