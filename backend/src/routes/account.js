const router = require("express").Router();
const { z } = require("zod");
const prisma = require("../db");
const auth = require("../middleware/auth");

router.get("/balance", auth, async (req, res) => {
  const acc = await prisma.account.findUnique({ where: { userId: req.userId } });
  res.json({ balance: acc.balance / 100 });
});

const transferSchema = z.object({ to: z.number().int(), amount: z.number().positive() });

router.post("/transfer", auth, async (req, res) => {
  const p = transferSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ message: "Invalid inputs" });

  const to = p.data.to;
  const paise = Math.round(p.data.amount * 100);
  if (to === req.userId) return res.status(400).json({ message: "Can't send to yourself" });

  try {
    await prisma.$transaction(async (tx) => {
      // dono rows lock (id order mein, taaki deadlock na ho)
      await tx.$queryRaw`SELECT id FROM "Account" WHERE "userId" IN (${req.userId}, ${to}) ORDER BY id FOR UPDATE`;

      const from = await tx.account.findUnique({ where: { userId: req.userId } });
      const receiver = await tx.account.findUnique({ where: { userId: to } });
      if (!receiver) throw new Error("Invalid account");
      if (from.balance < paise) throw new Error("Insufficient balance");

      await tx.account.update({ where: { userId: req.userId }, data: { balance: { decrement: paise } } });
      await tx.account.update({ where: { userId: to }, data: { balance: { increment: paise } } });
      await tx.transfer.create({ data: { fromId: from.id, toId: receiver.id, amount: paise } });
    });
    res.json({ message: "Transfer successful" });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});


const Razorpay = require("razorpay");
const crypto = require("crypto");
const rzp = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

router.post("/topup/order", auth, async (req, res) => {
  const rupees = Number(req.body.amount);
  if (!(rupees >= 1 && rupees <= 50000)) {
    return res.status(400).json({ message: "Amount 1 se 50000 ke beech rakho" });
  }
  try {
    const paise = Math.round(rupees * 100);
    const order = await rzp.orders.create({
      amount: paise,
      currency: "INR",
      receipt: `u${req.userId}_${Date.now()}`,
    });
    await prisma.topup.create({
      data: { userId: req.userId, orderId: order.id, amount: paise },
    });
    res.json({ orderId: order.id, amount: paise, keyId: process.env.RAZORPAY_KEY_ID });
  } catch (e) {
    console.error("order error", e);
    res.status(500).json({ message: "Could not create order" });
  }
});

router.post("/topup/verify", auth, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ message: "Missing fields" });
  }
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(razorpay_order_id + "|" + razorpay_payment_id)
    .digest("hex");
  if (expected !== razorpay_signature) {
    return res.status(400).json({ message: "Invalid signature" });
  }
  try {
    await prisma.$transaction(async (tx) => {
      const t = await tx.topup.findUnique({ where: { orderId: razorpay_order_id } });
      if (!t || t.userId !== req.userId) throw new Error("Unknown order");
      // status check = double credit nahi hoga (idempotent)
      const r = await tx.topup.updateMany({
        where: { orderId: razorpay_order_id, status: "created" },
        data: { status: "paid", paymentId: razorpay_payment_id },
      });
      if (r.count === 0) return;
      await tx.account.update({
        where: { userId: req.userId },
        data: { balance: { increment: t.amount } },
      });
    });
    res.json({ message: "Wallet topped up" });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

module.exports = router;
