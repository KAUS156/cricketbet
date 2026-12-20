// Sample match data (Dream11-style)

export const sports = [
  { id: "cricket", label: "CRICKET", active: true },
  { id: "football", label: "Football", active: false },
  { id: "basketball", label: "Basketball", active: false },
  { id: "baseball", label: "Baseball", active: false }
];

export const promoCards = [
  { id: 1, title: "MEGA CONTEST", sub: "Join Now", color: "#1a237e" },
  { id: 2, title: "IPL 2026", sub: "Early Access", color: "#b71c1c" },
  { id: 3, title: "CPL", sub: "Live Soon", color: "#004d40" },
  { id: 4, title: "TOP PICKS", sub: "Experts", color: "#e65100" }
];

export const matches = [
  {
    id: "m1",
    series: "ICC Men's T20 WC Africa Qualifier A",
    teamA: { code: "MAL", name: "Mali", flag: "🇲🇱" },
    teamB: { code: "LES", name: "Lesotho", flag: "🇱🇸" },
    timeLeft: "47m 16s",
    startTime: "04:20 PM",
    prize: "Mega ₹6.5 Lakhs",
    lineups: false,
    status: "upcoming"
  },
  {
    id: "m2",
    series: "Zim Afro T10",
    teamA: { code: "HB", name: "Harare Bolts", flag: "🇿🇼" },
    teamB: { code: "NYSL", name: "NYS Lagos", flag: "🇳🇬" },
    timeLeft: "2h 57m",
    startTime: "06:30 PM",
    prize: "Mega ₹75 Lakhs",
    lineups: true,
    lineupNote: "D Shanaka, R van der-Dussen",
    status: "upcoming"
  },
  {
    id: "m3",
    series: "ECC International T10",
    teamA: { code: "EST", name: "Estonia", flag: "🇪🇪" },
    teamB: { code: "IOM", name: "Isle of Man", flag: "🇮🇲" },
    timeLeft: "1h 42m",
    startTime: "05:10 PM",
    prize: "Mega ₹3 Crores",
    lineups: false,
    status: "upcoming"
  },
  {
    id: "m4",
    series: "ICC Men's T20 WC Africa Qualifier A",
    teamA: { code: "RWA", name: "Rwanda", flag: "🇷🇼" },
    teamB: { code: "NGA", name: "Nigeria", flag: "🇳🇬" },
    timeLeft: "3h 10m",
    startTime: "07:00 PM",
    prize: "Mega ₹8 Lakhs",
    lineups: false,
    status: "upcoming"
  },
  {
    id: "m5",
    series: "Zim Afro T10",
    teamA: { code: "CT", name: "Cape Town", flag: "🇿🇦" },
    teamB: { code: "DJ", name: "Durban Jets", flag: "🇿🇦" },
    timeLeft: "5h 20m",
    startTime: "09:00 PM",
    prize: "Mega ₹50 Lakhs",
    lineups: true,
    lineupNote: "Q de Kock, T Bavuma",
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
