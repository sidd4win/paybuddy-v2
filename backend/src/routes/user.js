const router = require("express").Router();
const { z } = require("zod");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../db");
const auth = require("../middleware/auth");

const signupSchema = z.object({
  username: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
});
const signinSchema = z.object({ username: z.string().email(), password: z.string() });

const sign = (id) => jwt.sign({ userId: id }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post("/signup", async (req, res) => {
  const p = signupSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ message: "Invalid inputs" });

  const exists = await prisma.user.findUnique({ where: { username: p.data.username } });
  if (exists) return res.status(409).json({ message: "Email already taken" });

  const user = await prisma.user.create({
    data: {
      ...p.data,
      password: await bcrypt.hash(p.data.password, 10),
      account: { create: { balance: 100000 } }, // 1000 rupees welcome balance (paise mein)
    },
  });
  res.json({ token: sign(user.id) });
});

router.post("/signin", async (req, res) => {
  const p = signinSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ message: "Invalid inputs" });

  const user = await prisma.user.findUnique({ where: { username: p.data.username } });
  if (!user || !(await bcrypt.compare(p.data.password, user.password))) {
    return res.status(401).json({ message: "Wrong email or password" });
  }
  res.json({ token: sign(user.id) });
});

router.get("/me", auth, async (req, res) => {
  const u = await prisma.user.findUnique({
    where: { id: req.userId },
    select: { id: true, firstName: true, lastName: true },
  });
  if (!u) return res.status(404).json({ message: "User not found" });
  res.json(u);
});

router.get("/bulk", auth, async (req, res) => {
  const f = String(req.query.filter || "");
  const users = await prisma.user.findMany({
    where: {
      id: { not: req.userId },
      OR: [
        { firstName: { contains: f, mode: "insensitive" } },
        { lastName: { contains: f, mode: "insensitive" } },
      ],
    },
    select: { id: true, firstName: true, lastName: true },
    take: 20,
  });
  res.json({ users });
});

module.exports = router;
