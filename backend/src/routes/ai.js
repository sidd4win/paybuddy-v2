const router = require("express").Router();
const { GoogleGenAI } = require("@google/genai");
const auth = require("../middleware/auth");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const SYSTEM = `You are PayBuddy Assistant inside the PayBuddy v2 wallet app (a demo project running in test mode).
Help users with: adding money, sending money to friends, and general questions about the app.
Keep answers short and friendly. Reply in the same language the user writes (Hinglish is fine).
You cannot see balances or move money. Never ask for passwords, OTPs, card numbers or Aadhaar numbers, and tell users not to share them.
Do not give investment, tax or legal advice.`;

// simple rate limit: 10 messages / minute / user
const hits = new Map();
function limited(userId) {
  const now = Date.now();
  const arr = (hits.get(userId) || []).filter((t) => now - t < 60000);
  if (arr.length >= 10) {
    hits.set(userId, arr);
    return true;
  }
  arr.push(now);
  hits.set(userId, arr);
  return false;
}

router.post("/chat", auth, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ message: "AI abhi configured nahi hai" });
  if (limited(req.userId)) return res.status(429).json({ message: "Thoda ruko, 1 minute mein 10 messages hi allowed hain" });

  const raw = Array.isArray(req.body?.messages) ? req.body.messages.slice(-10) : [];
  const contents = raw
    .filter((m) => m && (m.role === "user" || m.role === "model") && typeof m.text === "string" && m.text.trim())
    .map((m) => ({ role: m.role, parts: [{ text: m.text.slice(0, 2000) }] }));
  while (contents.length && contents[0].role !== "user") contents.shift();
  if (!contents.length || contents[contents.length - 1].role !== "user") {
    return res.status(400).json({ message: "Invalid messages" });
  }

  try {
    const r = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: { systemInstruction: SYSTEM },
    });
    res.json({ reply: r.text || "Sorry, samajh nahi aaya. Dobara poochho?" });
  } catch (e) {
    console.error("gemini error:", e.message);
    res.status(502).json({ message: "AI abhi available nahi hai" });
  }
});

module.exports = router;
