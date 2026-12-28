require("dotenv").config();
const express = require("express");
const crypto = require("crypto");
const Razorpay = require("razorpay");
const path = require("path");

const app = express();
app.set("trust proxy", 1);

// ============================================================
// REQUEST LOGGER (debugging ke liye)
// ============================================================
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});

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

// RazorpayX SDK method names version ke hisaab se alag hote hain
const contactsApi = razorpayx.contacts;
const fundAccountsApi = razorpayx.fundAccounts || razorpayx.fundAccount;
const payoutsApi = razorpayx.payouts || razorpayx.payout;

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

    let event;
    try {
      event = JSON.parse(req.body.toString());
    } catch {
      return res.status(400).json({ error: "Invalid JSON" });
    }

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

    let event;
    try {
      event = JSON.parse(req.body.toString());
    } catch {
      return res.status(400).json({ error: "Invalid JSON" });
    }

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
// ✅ STATIC FILES — parent folder (root) se serve karo
// (index.html, style.css, script.js, images, etc.)
// ============================================================
app.use(express.static(path.join(__dirname, "..")));

// ============================================================
// ✅ ROOT ROUTE — parent folder me index.html serve karo
// ============================================================
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "index.html"));
});

// ============================================================
// ADD MONEY — Razorpay Order Create
// ============================================================
app.post("/api/create-order", async (req, res) => {
  try {
    const { amount, phone } = req.body;

    if (!amount || Number(amount) < 1) {
      return res.status(400).json({ error: "Invalid amount" });
    }

    const order = await razorpay.orders.create({
      amount: Math.round(Number(amount) * 100),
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
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        error: "Missing payment fields",
      });
    }

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid signature" });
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

    if (!amount || Number(amount) < 1) {
      return res.status(400).json({ error: "Invalid amount" });
    }
    if (!upiId || !upiId.includes("@")) {
      return res.status(400).json({ error: "Invalid UPI ID" });
    }
    if (!process.env.RAZORPAYX_ACCOUNT_NUMBER) {
      return res
        .status(500)
        .json({ error: "RAZORPAYX_ACCOUNT_NUMBER missing in .env" });
    }

    // 1) Contact
    const contact = await contactsApi.create({
      name: `User ${phone || Date.now()}`,
      contact: phone || "",
      type: "customer",
      reference_id: `user_${phone || "anon"}_${Date.now()}`,
      notes: { phone: phone || "" },
    });

    // 2) Fund Account (UPI VPA)
    const fundAccount = await fundAccountsApi.create({
      contact_id: contact.id,
      account_type: "vpa",
      vpa: { address: upiId },
    });

    // 3) Payout
    const payout = await payoutsApi.create({
      account_number: process.env.RAZORPAYX_ACCOUNT_NUMBER,
      fund_account_id: fundAccount.id,
      amount: Math.round(Number(amount) * 100),
      currency: "INR",
      mode: "UPI",
      purpose: "payout",
      queue_if_low_balance: true,
      reference_id: `wd_${phone || "anon"}_${Date.now()}`,
      narration: "Withdrawal",
      notes: { phone: phone || "" },
    });

    res.json({
      success: true,
      payoutId: payout.id,
      status: payout.status,
      amount: payout.amount / 100,
      contactId: contact.id,
      fundAccountId: fundAccount.id,
    });
  } catch (err) {
    console.error("Withdraw error:", err);
    const msg = err?.error?.description || err?.message || "Withdraw failed";
    res.status(500).json({ error: msg });
  }
});

// ============================================================
// HEALTH CHECK
// ============================================================
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: Date.now(),
    env: {
      razorpay: !!process.env.RAZORPAY_KEY_ID,
      razorpayx: !!process.env.RAZORPAYX_KEY_ID,
      razorpayxAccount: !!process.env.RAZORPAYX_ACCOUNT_NUMBER,
    },
  });
});

// ============================================================
// 404 HANDLER
// ============================================================
app.use((req, res) => {
  if (req.path.startsWith("/api")) {
    return res
      .status(404)
      .json({ error: "Route not found", path: req.originalUrl });
  }
  res.status(404).send(`Cannot ${req.method} ${req.originalUrl}`);
});

// ============================================================
// GLOBAL ERROR HANDLER
// ============================================================
app.use((err, req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: err.message || "Internal Server Error" });
});

// ============================================================
// START SERVER
// ============================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log("========================================");
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
  console.log(`🌐 Frontend: http://localhost:${PORT}/`);
  console.log(`❤️  Health:   http://localhost:${PORT}/api/health`);
  console.log("========================================");
  console.log(
    `Razorpay Key:        ${process.env.RAZORPAY_KEY_ID ? "✅" : "❌ missing"}`
  );
  console.log(
    `Razorpay Secret:     ${process.env.RAZORPAY_KEY_SECRET ? "✅" : "❌ missing"}`
  );
  console.log(
    `Razorpay Webhook:    ${process.env.RAZORPAY_WEBHOOK_SECRET ? "✅" : "❌ missing"}`
  );
  console.log(
    `RazorpayX Key:       ${process.env.RAZORPAYX_KEY_ID ? "✅" : "❌ missing"}`
  );
  console.log(
    `RazorpayX Secret:    ${process.env.RAZORPAYX_KEY_SECRET ? "✅" : "❌ missing"}`
  );
  console.log(
    `RazorpayX Webhook:   ${process.env.RAZORPAYX_WEBHOOK_SECRET ? "✅" : "❌ missing"}`
  );
  console.log(
    `RazorpayX Account:   ${process.env.RAZORPAYX_ACCOUNT_NUMBER ? "✅" : "❌ missing"}`
  );
  console.log("========================================");
});