import express from 'express';
import { PrismaClient } from '../generated/prisma/client.js';
import bcrypt from 'bcrypt';

const router = express.Router();
const prisma = new PrismaClient();

// 🔹 CREATE User
router.post("/", async (req, res) => {
  try {
    const { email, username, phone, password, gender, address } = req.body;

    if (!email || !username || !phone || !password || !gender || !address) {
      return res.status(400).json({
        status: false,
        message: "Semua field (email, username, phone, password, gender, address) wajib diisi",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.users.create({
      data: {
        email,
        username,
        phone,
        password: hashedPassword,
        gender,
        address,
      },
    });

    res.status(201).json({
      status: true,
      message: "User berhasil ditambahkan",
      data: newUser,
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ All Users dengan Pagination & Search (tanpa mode)
router.get("/", async (req, res) => {
  try {
    let { page = 1, limit = 10, search = "" } = req.query;
    page = Number(page);
    limit = Number(limit);
    const skip = (page - 1) * limit;

    const users = await prisma.users.findMany({
      where: {
        OR: [
          { email: { contains: search } },
          { username: { contains: search } }
        ],
      },
      skip,
      take: limit,
      orderBy: { id: 'asc' },
    });

    const totalUsers = await prisma.users.count({
      where: {
        OR: [
          { email: { contains: search } },
          { username: { contains: search } }
        ],
      },
    });

    res.json({
      status: true,
      page,
      limit,
      total: totalUsers,
      totalPages: Math.ceil(totalUsers / limit),
      data: users,
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 READ User by ID
router.get("/:id", async (req, res) => {
  try {
    const user = await prisma.users.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!user) return res.status(404).json({ status: false, message: "User tidak ditemukan" });

    res.json({ status: true, data: user });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 UPDATE User
router.put("/:id", async (req, res) => {
  try {
    const { email, username, phone, password, gender, address } = req.body;

    let dataToUpdate = { email, username, phone, gender, address };
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      dataToUpdate.password = hashedPassword;
    }

    const updatedUser = await prisma.users.update({
      where: { id: Number(req.params.id) },
      data: dataToUpdate,
    });

    res.json({
      status: true,
      message: "User berhasil diperbarui",
      data: updatedUser,
    });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

// 🔹 DELETE User
router.delete("/:id", async (req, res) => {
  try {
    await prisma.users.delete({
      where: { id: Number(req.params.id) },
    });

    res.json({ status: true, message: "User berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
});

export default router;
