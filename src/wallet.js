// Demo wallet — localStorage. Baad mein Razorpay / PhonePe / Cashfree se replace karo.

const KEY = "c11_wallet_v1";

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { balance: 0, txs: [] };
  } catch {
    return { balance: 0, txs: [] };
  }
}

function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function getBalance() {
  return load().balance;
}

export function getTransactions() {
  return load().txs || [];
}

function pushTx(type, amount, note) {
  const data = load();
  data.txs.unshift({
    id: "tx_" + Date.now(),
    type, // credit | debit | withdraw
    amount,
    note,
    at: new Date().toISOString()
  });
  data.txs = data.txs.slice(0, 50);
  save(data);
}

/** Add money (demo). Real UPI ke liye payment gateway callback ke baad call karo. */
export function addMoney(amount, note = "UPI top-up") {
  amount = Math.floor(Number(amount));
  if (!amount || amount < 1) throw new Error("Invalid amount");
  const data = load();
  data.balance += amount;
  save(data);
  pushTx("credit", amount, note);
  return data.balance;
}

/** Join contest — deduct entry fee */
export function deduct(amount, note = "Contest entry") {
  amount = Math.floor(Number(amount));
  const data = load();
  if (data.balance < amount) throw new Error("Insufficient balance");
  data.balance -= amount;
  save(data);
  pushTx("debit", amount, note);
  return data.balance;
}

/** Credit winnings */
export function creditWin(amount, note = "Contest winnings") {
  amount = Math.floor(Number(amount));
  if (amount < 1) return getBalance();
  const data = load();
  data.balance += amount;
  save(data);
  pushTx("credit", amount, note);
  return data.balance;
}

/** Withdraw request (demo — marks pending, does not send real money) */
export function requestWithdraw(amount, upiId) {
  amount = Math.floor(Number(amount));
  const data = load();
  if (data.balance < amount) throw new Error("Insufficient balance");
  if (!upiId || !String(upiId).includes("@")) throw new Error("Enter valid UPI ID (e.g. name@upi)");
  data.balance -= amount;
  save(data);
  pushTx("withdraw", amount, `Withdraw to ${upiId} (pending)`);
  // Store pending withdrawals for admin
  const pending = JSON.parse(localStorage.getItem("c11_withdraws") || "[]");
  pending.unshift({
    id: "wd_" + Date.now(),
    amount,
    upiId,
    status: "pending",
    at: new Date().toISOString()
  });
  localStorage.setItem("c11_withdraws", JSON.stringify(pending.slice(0, 30)));
  return data.balance;
}

export function getPendingWithdraws() {
  try {
    return JSON.parse(localStorage.getItem("c11_withdraws") || "[]");
  } catch {
    return [];
  }
}
