// Contests store — localStorage demo. Admin creates; users join.

const KEY = "c11_contests_v1";
const JOINED = "c11_joined_v1";

function defaultContests() {
  return [
    {
      id: "c1",
      matchId: "m1",
      name: "Mega Contest",
      entry: 49,
      prize: 650000,
      spots: 10000,
      filled: 3421,
      firstPrize: 100000,
      type: "mega"
    },
    {
      id: "c2",
      matchId: "m1",
      name: "Head to Head",
      entry: 25,
      prize: 48,
      spots: 2,
      filled: 1,
      firstPrize: 48,
      type: "h2h"
    },
    {
      id: "c3",
      matchId: "m2",
      name: "Mega Contest",
      entry: 99,
      prize: 7500000,
      spots: 50000,
      filled: 12004,
      firstPrize: 500000,
      type: "mega"
    },
    {
      id: "c4",
      matchId: "m2",
      name: "Small League",
      entry: 19,
      prize: 100,
      spots: 6,
      filled: 3,
      firstPrize: 50,
      type: "small"
    },
    {
      id: "c5",
      matchId: "m3",
      name: "Winner Takes All",
      entry: 101,
      prize: 30000000,
      spots: 100000,
      filled: 45000,
      firstPrize: 1000000,
      type: "mega"
    }
  ];
}

export function getContests() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const d = defaultContests();
      localStorage.setItem(KEY, JSON.stringify(d));
      return d;
    }
    return JSON.parse(raw);
  } catch {
    return defaultContests();
  }
}

export function saveContests(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function getContestsForMatch(matchId) {
  return getContests().filter((c) => c.matchId === matchId);
}

export function addContest(contest) {
  const list = getContests();
  const item = {
    id: "c_" + Date.now(),
    filled: 0,
    type: contest.type || "mega",
    ...contest
  };
  list.unshift(item);
  saveContests(list);
  return item;
}

export function updateContest(id, patch) {
  const list = getContests();
  const i = list.findIndex((c) => c.id === id);
  if (i < 0) return null;
  list[i] = { ...list[i], ...patch };
  saveContests(list);
  return list[i];
}

export function deleteContest(id) {
  saveContests(getContests().filter((c) => c.id !== id));
}

function getJoinedMap() {
  try {
    return JSON.parse(localStorage.getItem(JOINED) || "{}");
  } catch {
    return {};
  }
}

export function getJoinedContestIds(phone) {
  const map = getJoinedMap();
  const key = String(phone || "guest").replace(/\D/g, "").slice(-10) || "guest";
  return map[key] || [];
}

export function markJoined(phone, contestId) {
  const map = getJoinedMap();
  const key = String(phone || "guest").replace(/\D/g, "").slice(-10) || "guest";
  if (!map[key]) map[key] = [];
  if (!map[key].includes(contestId)) map[key].push(contestId);
  localStorage.setItem(JOINED, JSON.stringify(map));
}

export function hasJoined(phone, contestId) {
  return getJoinedContestIds(phone).includes(contestId);
}

/** Join: check spots, mark filled, caller must deduct wallet */
export function joinContest(contestId, phone) {
  const list = getContests();
  const c = list.find((x) => x.id === contestId);
  if (!c) throw new Error("Contest not found");
  if (c.filled >= c.spots) throw new Error("Contest is full");
  if (hasJoined(phone, contestId)) throw new Error("Already joined");
  c.filled += 1;
  saveContests(list);
  markJoined(phone, contestId);
  return c;
}

export function formatINR(n) {
  n = Number(n) || 0;
  if (n >= 10000000) return "₹" + (n / 10000000).toFixed(2).replace(/\.00$/, "") + " Cr";
  if (n >= 100000) return "₹" + (n / 100000).toFixed(2).replace(/\.00$/, "") + " Lakh";
  return "₹" + n.toLocaleString("en-IN");
}
