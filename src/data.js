// Real upcoming cricket matches (updated Dec 22, 2026)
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

export const matches = [
  {
    id: "m1",
    series: "Sri Lanka tour of India 2026 • 1st T20I",
    teamA: { code: "IND", name: "India", flag: "🇮🇳" },
    teamB: { code: "SL", name: "Sri Lanka", flag: "🇱🇰" },
    timeLeft: "Today",
    startTime: "07:00 PM",
    prize: "Mega ₹5 Crores",
    lineups: true,
    lineupNote: "Lineups expected",
    status: "upcoming"
  },
  {
    id: "m2",
    series: "Big Bash League 2026-27 • 9th Match",
    teamA: { code: "SS", name: "Sydney Sixers", flag: "🇦🇺" },
    teamB: { code: "MR", name: "Melbourne Renegades", flag: "🇦🇺" },
    timeLeft: "Today",
    startTime: "01:45 PM",
    prize: "Mega ₹75 Lakhs",
    lineups: true,
    lineupNote: "Lineups out",
    status: "upcoming"
  },
  {
    id: "m3",
    series: "India Women tour of South Africa • 3rd ODI",
    teamA: { code: "SA-W", name: "South Africa Women", flag: "🇿🇦" },
    teamB: { code: "IND-W", name: "India Women", flag: "🇮🇳" },
    timeLeft: "Today",
    startTime: "05:30 PM",
    prize: "Mega ₹25 Lakhs",
    lineups: false,
    status: "upcoming"
  },
  {
    id: "m4",
    series: "Sri Lanka tour of India 2026 • 2nd T20I",
    teamA: { code: "IND", name: "India", flag: "🇮🇳" },
    teamB: { code: "SL", name: "Sri Lanka", flag: "🇱🇰" },
    timeLeft: "2d",
    startTime: "07:00 PM",
    prize: "Mega ₹5 Crores",
    lineups: false,
    status: "upcoming"
  },
  {
    id: "m5",
    series: "Sri Lanka tour of India 2026 • 3rd T20I",
    teamA: { code: "IND", name: "India", flag: "🇮🇳" },
    teamB: { code: "SL", name: "Sri Lanka", flag: "🇱🇰" },
    timeLeft: "5d",
    startTime: "07:00 PM",
    prize: "Mega ₹5 Crores",
    lineups: false,
    status: "upcoming"
  },
  {
    id: "m6",
    series: "Trans-Tasman Trophy • 3rd Test",
    teamA: { code: "AUS", name: "Australia", flag: "🇦🇺" },
    teamB: { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
    timeLeft: "4d",
    startTime: "05:00 AM",
    prize: "Mega ₹2 Crores",
    lineups: false,
    status: "upcoming"
  },
  {
    id: "m7",
    series: "England tour of South Africa • 2nd Test",
    teamA: { code: "SA", name: "South Africa", flag: "🇿🇦" },
    teamB: { code: "ENG", name: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    timeLeft: "4d",
    startTime: "01:30 PM",
    prize: "Mega ₹2 Crores",
    lineups: false,
    status: "upcoming"
  }
];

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
