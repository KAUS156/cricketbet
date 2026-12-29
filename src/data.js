// data.js — No demo matches. Admin adds matches from Admin Panel.

export const sports = [
  { id: "cricket", label: "CRICKET", active: true },
  { id: "football", label: "Football", active: false },
  { id: "basketball", label: "Basketball", active: false },
  { id: "baseball", label: "Baseball", active: false }
];

export const promoCards = [
  { id: 1, title: "MEGA CONTEST", sub: "Join Now", color: "#1a237e" },
  { id: 2, title: "IND vs SL", sub: "T20 Series", color: "#b71c1c" },
  { id: 3, title: "BBL 2026", sub: "Live Soon", color: "#004d40" },
  { id: 4, title: "TOP PICKS", sub: "Experts", color: "#e65100" }
];

// ✅ Empty — koi demo match nahi. Admin panel se add karo.
export const matches = [];

// Admin phone numbers (last 10 digits) — change as needed
export const ADMIN_PHONES = [
  "9999999999",
  "7015532197"
];

export function isAdmin(phone) {
  if (!phone) return false;
  const digits = String(phone).replace(/\D/g, "").slice(-10);
  return ADMIN_PHONES.includes(digits);
}