/**
 * Cricket11 Fantasy Store
 * - localStorage for demo (works offline)
 * - Ready to switch to Firestore later
 */

const KEYS = {
  matches: "c11_matches",
  players: "c11_players",
  contests: "c11_contests",
  teams: "c11_teams",
  wallets: "c11_wallets",
  entries: "c11_entries",
  withdrawals: "c11_withdrawals",
  transactions: "c11_transactions"
};

function load(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function uid(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// ---------- MATCHES ----------
export function getMatches() {
  return load(KEYS.matches, []);
}

export function saveMatch(match) {
  const list = getMatches();
  if (match.id) {
    const i = list.findIndex((m) => m.id === match.id);
    if (i >= 0) list[i] = { ...list[i], ...match };
    else list.push(match);
  } else {
    match.id = uid("m");
    list.push(match);
  }
  save(KEYS.matches, list);
  return match;
}

export function deleteMatch(id) {
  save(KEYS.matches, getMatches().filter((m) => m.id !== id));
  save(KEYS.players, getPlayers().filter((p) => p.matchId !== id));
  save(KEYS.contests, getContests().filter((c) => c.matchId !== id));
}

export function getMatch(id) {
  return getMatches().find((m) => m.id === id);
}

// ---------- PLAYERS ----------
export function getPlayers(matchId = null) {
  const all = load(KEYS.players, []);
  return matchId ? all.filter((p) => p.matchId === matchId) : all;
}

export function savePlayer(player) {
  const list = getPlayers();
  if (player.id) {
    const i = list.findIndex((p) => p.id === player.id);
    if (i >= 0) list[i] = { ...list[i], ...player };
    else list.push(player);
  } else {
    player.id = uid("p");
    list.push(player);
  }
  save(KEYS.players, list);
  return player;
}

export function savePlayersBulk(matchId, players) {
  const others = getPlayers().filter((p) => p.matchId !== matchId);
  const withIds = players.map((p) => ({
    ...p,
    id: p.id || uid("p"),
    matchId
  }));
  save(KEYS.players, [...others, ...withIds]);
  return withIds;
}

export function deletePlayer(id) {
  save(KEYS.players, getPlayers().filter((p) => p.id !== id));
}

// ---------- CONTESTS ----------
export function getContests(matchId = null) {
  const all = load(KEYS.contests, []);
  return matchId ? all.filter((c) => c.matchId === matchId) : all;
}

export function saveContest(contest) {
  const list = getContests();
  if (contest.id) {
    const i = list.findIndex((c) => c.id === contest.id);
    if (i >= 0) list[i] = { ...list[i], ...contest };
    else list.push(contest);
  } else {
    contest.id = uid("c");
    contest.filled = contest.filled || 0;
    list.push(contest);
  }
  save(KEYS.contests, list);
  return contest;
}

export function deleteContest(id) {
  save(KEYS.contests, getContests().filter((c) => c.id !== id));
}

// ---------- WALLET ----------
export function getWallet(phone) {
  const wallets = load(KEYS.wallets, {});
  if (!wallets[phone]) {
    wallets[phone] = { balance: 100, bonus: 50, winnings: 0 };
    save(KEYS.wallets, wallets);
  }
  return wallets[phone];
}

export function updateWallet(phone, patch) {
  const wallets = load(KEYS.wallets, {});
  wallets[phone] = { ...getWallet(phone), ...patch };
  save(KEYS.wallets, wallets);
  return wallets[phone];
}

export function deductBalance(phone, amount) {
  const w = getWallet(phone);
  if (w.balance < amount) return { ok: false, msg: "Insufficient balance" };
  w.balance = +(w.balance - amount).toFixed(2);
  updateWallet(phone, w);
  return { ok: true, wallet: w };
}

export function addWinnings(phone, amount) {
  const w = getWallet(phone);
  w.winnings = +(w.winnings + amount).toFixed(2);
  w.balance = +(w.balance + amount).toFixed(2);
  updateWallet(phone, w);
  addTransaction(phone, "win", amount, "Contest winnings");
  return w;
}

// ---------- TRANSACTIONS ----------
export function getTransactions(phone) {
  const all = load(KEYS.transactions, []);
  return phone ? all.filter((t) => t.userPhone === phone) : all;
}

export function addTransaction(phone, type, amount, note = "") {
  const all = load(KEYS.transactions, []);
  all.push({
    id: uid("tx"),
    userPhone: phone,
    type,
    amount,
    note,
    at: Date.now()
  });
  save(KEYS.transactions, all);
}

// ---------- WITHDRAW ----------
export function requestWithdraw(phone, amount, upiId) {
  const w = getWallet(phone);
  if (amount <= 0) return { ok: false, msg: "Invalid amount" };
  if (amount > w.winnings) return { ok: false, msg: "Insufficient winnings" };
  if (!upiId || upiId.length < 5) return { ok: false, msg: "Enter valid UPI ID" };

  const requests = load(KEYS.withdrawals, []);
  requests.push({
    id: uid("w"),
    userPhone: phone,
    amount,
    upiId,
    status: "pending",
    requestedAt: Date.now()
  });
  save(KEYS.withdrawals, requests);

  w.winnings = +(w.winnings - amount).toFixed(2);
  w.balance = +(w.balance - amount).toFixed(2);
  updateWallet(phone, w);

  addTransaction(phone, "withdraw", amount, `Withdraw to ${upiId}`);
  return { ok: true, wallet: w };
}

export function getWithdrawals(phone = null) {
  const all = load(KEYS.withdrawals, []);
  return phone ? all.filter((r) => r.userPhone === phone) : all;
}

export function addMoney(phone, amount) {
  if (amount <= 0) return { ok: false, msg: "Invalid amount" };
  const w = getWallet(phone);
  w.balance = +(w.balance + amount).toFixed(2);
  updateWallet(phone, w);
  addTransaction(phone, "add", amount, "Money added");
  return { ok: true, wallet: w };
}

// ---------- TEAMS & ENTRIES ----------
export function getTeams(userPhone = null, contestId = null) {
  let all = load(KEYS.teams, []);
  if (userPhone) all = all.filter((t) => t.userPhone === userPhone);
  if (contestId) all = all.filter((t) => t.contestId === contestId);
  return all;
}

export function saveTeam(team) {
  const list = load(KEYS.teams, []);
  if (team.id) {
    const i = list.findIndex((t) => t.id === team.id);
    if (i >= 0) list[i] = { ...list[i], ...team };
    else list.push(team);
  } else {
    team.id = uid("t");
    team.points = team.points || 0;
    list.push(team);
  }
  save(KEYS.teams, list);
  return team;
}

export function getEntries(contestId = null) {
  let all = load(KEYS.entries, []);
  if (contestId) all = all.filter((e) => e.contestId === contestId);
  return all;
}

export function joinContest({ userPhone, contestId, teamId, entryFee }) {
  const contest = getContests().find((c) => c.id === contestId);
  if (!contest) return { ok: false, msg: "Contest not found" };
  if (contest.filled >= contest.spots) return { ok: false, msg: "Contest full" };

  const paid = deductBalance(userPhone, entryFee);
  if (!paid.ok) return paid;

  const entries = load(KEYS.entries, []);
  entries.push({
    id: uid("e"),
    userPhone,
    contestId,
    teamId,
    entryFee,
    joinedAt: Date.now()
  });
  save(KEYS.entries, entries);

  contest.filled = (contest.filled || 0) + 1;
  saveContest(contest);

  addTransaction(userPhone, "join", entryFee, `Joined ${contest.name}`);
  return { ok: true, contest, wallet: paid.wallet };
}

// ---------- POINTS ----------
export const POINT_RULES = {
  run: 1,
  four: 1,
  six: 2,
  duck: -2,
  wicket: 25,
  maiden: 12,
  catch: 8,
  stumping: 12,
  runout: 6,
  captainMult: 2,
  vcMult: 1.5
};

export function updatePlayerStats(playerId, stats) {
  const players = getPlayers();
  const i = players.findIndex((p) => p.id === playerId);
  if (i < 0) return;
  players[i].stats = { ...(players[i].stats || {}), ...stats };
  players[i].points = calcPlayerPoints(players[i]);
  save(KEYS.players, players);
  recalcMatchTeams(players[i].matchId);
}

function calcPlayerPoints(p) {
  const s = p.stats || {};
  let pts = 0;
  pts += (s.runs || 0) * POINT_RULES.run;
  pts += (s.fours || 0) * POINT_RULES.four;
  pts += (s.sixes || 0) * POINT_RULES.six;
  if ((s.runs === 0 || s.runs === undefined) && s.ballsFaced > 0) pts += POINT_RULES.duck;
  pts += (s.wickets || 0) * POINT_RULES.wicket;
  pts += (s.maidens || 0) * POINT_RULES.maiden;
  if (s.overs >= 2 && s.runsConceded != null) {
    const eco = s.runsConceded / s.overs;
    if (eco < 5) pts += 6;
    else if (eco < 6) pts += 4;
    else if (eco >= 9 && eco < 10) pts -= 1;
    else if (eco >= 10) pts -= 3;
  }
  pts += (s.catches || 0) * POINT_RULES.catch;
  pts += (s.stumpings || 0) * POINT_RULES.stumping;
  pts += (s.runouts || 0) * POINT_RULES.runout;
  return +pts.toFixed(1);
}

function recalcMatchTeams(matchId) {
  const players = getPlayers(matchId);
  const pMap = Object.fromEntries(players.map((p) => [p.id, p]));
  const teams = load(KEYS.teams, []);
  teams.forEach((t) => {
    if (t.matchId !== matchId) return;
    let total = 0;
    (t.playerIds || []).forEach((pid) => {
      const pl = pMap[pid];
      if (!pl) return;
      let pts = pl.points || 0;
      if (pid === t.captainId) pts *= POINT_RULES.captainMult;
      else if (pid === t.vcId) pts *= POINT_RULES.vcMult;
      total += pts;
    });
    t.points = +total.toFixed(1);
  });
  save(KEYS.teams, teams);
}

// ---------- LEADERBOARD ----------
export function getLeaderboard(contestId) {
  const entries = getEntries(contestId);
  const teams = load(KEYS.teams, []);
  const rows = entries.map((e) => {
    const team = teams.find((t) => t.id === e.teamId);
    return {
      entryId: e.id,
      userPhone: e.userPhone,
      teamId: e.teamId,
      points: team?.points || 0,
      team
    };
  });
  rows.sort((a, b) => b.points - a.points);
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}

export function getUserRank(contestId, userPhone) {
  const board = getLeaderboard(contestId);
  return board.find((r) => r.userPhone === userPhone) || null;
}

// ---------- SEED ----------
export function seedIfEmpty() {
  if (getMatches().length > 0) return;

  const m1 = saveMatch({
    series: "Sri Lanka tour of India 2026 • 1st T20I",
    teamA: { code: "IND", name: "India", flag: "🇮🇳" },
    teamB: { code: "SL", name: "Sri Lanka", flag: "🇱🇰" },
    startTime: "07:00 PM",
    startAt: Date.now() + 8 * 3600000,
    status: "upcoming",
    venue: "Niranjan Shah Stadium, Rajkot"
  });

  const indPlayers = [
    { name: "Rohit Sharma", role: "BAT", credits: 10, team: "IND" },
    { name: "Virat Kohli", role: "BAT", credits: 10, team: "IND" },
    { name: "Suryakumar Yadav", role: "BAT", credits: 9.5, team: "IND" },
    { name: "Shivam Dube", role: "AR", credits: 8.5, team: "IND" },
    { name: "Hardik Pandya", role: "AR", credits: 9, team: "IND" },
    { name: "Axar Patel", role: "AR", credits: 8.5, team: "IND" },
    { name: "Rishabh Pant", role: "WK", credits: 9, team: "IND" },
    { name: "Jasprit Bumrah", role: "BOWL", credits: 9, team: "IND" },
    { name: "Arshdeep Singh", role: "BOWL", credits: 8.5, team: "IND" },
    { name: "Kuldeep Yadav", role: "BOWL", credits: 8.5, team: "IND" },
    { name: "Mohammed Siraj", role: "BOWL", credits: 8, team: "IND" },
    { name: "Yashasvi Jaiswal", role: "BAT", credits: 9, team: "IND" },
    { name: "Tilak Varma", role: "BAT", credits: 8.5, team: "IND" }
  ];
  const slPlayers = [
    { name: "Kusal Mendis", role: "WK", credits: 9, team: "SL" },
    { name: "Pathum Nissanka", role: "BAT", credits: 8.5, team: "SL" },
    { name: "Kusal Perera", role: "BAT", credits: 8.5, team: "SL" },
    { name: "Charith Asalanka", role: "BAT", credits: 8.5, team: "SL" },
    { name: "Kamindu Mendis", role: "AR", credits: 8, team: "SL" },
    { name: "Wanindu Hasaranga", role: "AR", credits: 9, team: "SL" },
    { name: "Dasun Shanaka", role: "AR", credits: 8, team: "SL" },
    { name: "Maheesh Theekshana", role: "BOWL", credits: 8.5, team: "SL" },
    { name: "Matheesha Pathirana", role: "BOWL", credits: 8.5, team: "SL" },
    { name: "Nuwan Thushara", role: "BOWL", credits: 8, team: "SL" },
    { name: "Dushmantha Chameera", role: "BOWL", credits: 8, team: "SL" },
    { name: "Bhanuka Rajapaksa", role: "BAT", credits: 8, team: "SL" }
  ];
  savePlayersBulk(m1.id, [...indPlayers, ...slPlayers].map((p) => ({ ...p, matchId: m1.id, points: 0, stats: {} })));

  saveContest({
    matchId: m1.id, name: "Mega Contest", entryFee: 49, spots: 10000,
    filled: 2341, prizePool: 400000, firstPrize: 100000, type: "mega"
  });
  saveContest({
    matchId: m1.id, name: "Head to Head", entryFee: 25, spots: 2,
    filled: 1, prizePool: 45, firstPrize: 45, type: "h2h"
  });
  saveContest({
    matchId: m1.id, name: "Small League", entryFee: 19, spots: 20,
    filled: 12, prizePool: 320, firstPrize: 100, type: "small"
  });

  const m2 = saveMatch({
    series: "Big Bash League 2026-27 • 9th Match",
    teamA: { code: "SS", name: "Sydney Sixers", flag: "🇦🇺" },
    teamB: { code: "MR", name: "Melbourne Renegades", flag: "🇦🇺" },
    startTime: "01:45 PM",
    startAt: Date.now() + 3 * 3600000,
    status: "upcoming",
    venue: "SCG, Sydney"
  });
  saveContest({
    matchId: m2.id, name: "Mega Contest", entryFee: 29, spots: 5000,
    filled: 890, prizePool: 120000, firstPrize: 25000, type: "mega"
  });
}