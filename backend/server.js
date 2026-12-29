require("dotenv").config();
const express = require("express");
const crypto = require("crypto");
const cors = require("cors");
const Razorpay = require("razorpay");

const app = express();

// ============================================================
// CORS — frontend (Render Static Site) se requests allow karo
// ============================================================
app.use(cors({
  origin: "*", // production mein apne frontend URL se replace karo
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"]
}));

// ============================================================
// RAZORPAY INSTANCES
// ============================================================
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const razorpayx = new Razorpay({
  key_id: process.env.RAZORPAYX_KEY_ID,
  key_secret: process.env.RAZORPAYX_KEY_SECRET,
});

// ============================================================
// WEBHOOK ROUTES — raw body chahiye, isliye express.json() se PEHLE
// ============================================================
app.post(
  "/api/webhook/razorpay",
  express.raw({ type: "application/json" }),
  (req, res) => {
    const signature = req.headers["x-razorpay-signature"];
    if (!signature) return res.status(400).json({ error: "No signature" });

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(req.body)
      .digest("hex");

    if (expected !== signature) {
      return res.status(400).json({ error: "Invalid signature" });
    }

    const event = JSON.parse(req.body.toString());
    console.log("Razorpay Webhook:", event.event);

    if (event.event === "payment.captured") {
      const payment = event.payload.payment.entity;
      const phone = payment.notes?.phone;
      const amount = payment.amount / 100;
      console.log(`Payment captured: ₹${amount} from ${phone}`);
    }

    res.status(200).json({ received: true });
  }
);

app.post(
  "/api/webhook/razorpayx",
  express.raw({ type: "application/json" }),
  (req, res) => {
    const signature = req.headers["x-razorpay-signature"];
    if (!signature) return res.status(400).json({ error: "No signature" });

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAYX_WEBHOOK_SECRET)
      .update(req.body)
      .digest("hex");

    if (expected !== signature) {
      return res.status(400).json({ error: "Invalid signature" });
    }

    const event = JSON.parse(req.body.toString());
    console.log("RazorpayX Webhook:", event.event);

    if (event.event === "payout.processed") {
      const payout = event.payload.payout.entity;
      console.log(`Payout processed: ${payout.id} - ₹${payout.amount / 100}`);
    }
    if (event.event === "payout.failed") {
      const payout = event.payload.payout.entity;
      console.log(`Payout failed: ${payout.id} - ${payout.failure_reason}`);
    }

    res.status(200).json({ received: true });
  }
);

// ============================================================
// JSON PARSER (webhook routes ke baad)
// ============================================================
app.use(express.json());

// ============================================================
// ROOT
// ============================================================
app.get("/", (req, res) => {
  res.json({
    name: "Cricket 11 Backend",
    status: "running",
    endpoints: [
      "GET /api/health",
      "POST /api/create-order",
      "POST /api/verify-payment",
      "POST /api/withdraw"
    ]
  });
});

// ============================================================
// HEALTH CHECK
// ============================================================
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

// ============================================================
// ADD MONEY — Razorpay Order Create
// ============================================================
app.post("/api/create-order", async (req, res) => {
  try {
    const { amount, phone } = req.body;
    if (!amount || amount < 1) {
      return res.status(400).json({ error: "Invalid amount" });
    }

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
      notes: { phone: phone || "" },
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("Order create error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// VERIFY PAYMENT SIGNATURE
// ============================================================
app.post("/api/verify-payment", (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      return res.status(400).json({ success: false, error: "Invalid signature" });
    }

    res.json({ success: true, message: "Payment verified" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// WITHDRAW — RazorpayX Payout
// ============================================================
app.post("/api/withdraw", async (req, res) => {
  try {
    const { amount, upiId, phone } = req.body;
    if (!amount || amount < 1) {
      return res.status(400).json({ error: "Invalid amount" });
    }
    if (!upiId || !upiId.includes("@")) {
      return res.status(400).json({ error: "Invalid UPI ID" });
    }

    // Step 1: Contact create karo
    const contact = await razorpayx.contacts.create({
      name: `User ${phone}`,
      type: "customer",
      reference_id: `user_${phone}_${Date.now()}`,
      notes: { phone: phone || "" },
    });

    // Step 2: Fund Account create karo (UPI)
    const fundAccount = await razorpayx.fundAccounts.create({
      contact_id: contact.id,
      account_type: "vpa",
      vpa: { address: upiId },
    });

    // Step 3: Payout create karo
    const payout = await razorpayx.payouts.create({
      account_number: process.env.RAZORPAYX_ACCOUNT_NUMBER,
      fund_account_id: fundAccount.id,
      amount: Math.round(amount * 100),
      currency: "INR",
      mode: "UPI",
      purpose: "payout",
      reference_id: `wd_${phone}_${Date.now()}`,
      notes: { phone: phone || "" },
    });

    res.json({
      success: true,
      payoutId: payout.id,
      status: payout.status,
      amount: payout.amount / 100,
    });
  } catch (err) {
    console.error("Withdraw error:", err);
    res.status(500).json({ error: err.message || "Withdraw failed" });
  }
});

// ============================================================
// START SERVER
// ============================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("========================================");
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
  console.log(`🌐 Frontend: http://localhost:${PORT}/`);
  console.log(`❤️  Health:   http://localhost:${PORT}/api/health`);
  console.log("========================================");
  console.log(`Razorpay Key:        ${process.env.RAZORPAY_KEY_ID ? "✅" : "❌"}`);
  console.log(`Razorpay Secret:     ${process.env.RAZORPAY_KEY_SECRET ? "✅" : "❌"}`);
  console.log(`Razorpay Webhook:    ${process.env.RAZORPAY_WEBHOOK_SECRET ? "✅" : "❌"}`);
  console.log(`RazorpayX Key:       ${process.env.RAZORPAYX_KEY_ID ? "✅" : "❌"}`);
  console.log(`RazorpayX Secret:    ${process.env.RAZORPAYX_KEY_SECRET ? "✅" : "❌"}`);
  console.log(`RazorpayX Webhook:   ${process.env.RAZORPAYX_WEBHOOK_SECRET ? "✅" : "❌"}`);
  console.log(`RazorpayX Account:   ${process.env.RAZORPAYX_ACCOUNT_NUMBER ? "✅" : "❌"}`);
  console.log("========================================");
});