/**
 * Roanuz Cricket API client
 * Docs: https://www.cricketapi.com/v5/docs/
 */

const PROJECT_KEY = import.meta.env.VITE_ROANUZ_PROJECT_KEY || "RS_P_2135003313257713697";
const API_KEY = import.meta.env.VITE_ROANUZ_API_KEY || "RS5:fafa7974128957c6005beaeb63bf8bf3";

const BASE = "https://api.sports.roanuz.com/v5";

let cachedToken = null;
let tokenExpiresAt = 0;

async function getToken() {
  const now = Date.now();
  if (cachedToken && now < tokenExpiresAt - 60_000) {
    return cachedToken;
  }

  const res = await fetch(`${BASE}/core/${PROJECT_KEY}/auth/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: API_KEY }),
  });

  const json = await res.json();
  if (!res.ok || json.error) {
    throw new Error(json?.error?.msg || `Auth failed (${res.status})`);
  }

  // Response shape: { data: { token, expires } } or similar
  const token = json?.data?.token || json?.token;
  const expires = json?.data?.expires || json?.expires;

  if (!token) {
    throw new Error("No token in auth response");
  }

  cachedToken = token;
  // expires is usually unix timestamp or ISO; treat as seconds from now if number small
  if (typeof expires === "number") {
    tokenExpiresAt = expires > 1e12 ? expires : now + expires * 1000;
  } else {
    tokenExpiresAt = now + 23 * 60 * 60 * 1000; // ~23h default
  }

  return cachedToken;
}

/**
 * Fetch featured matches (live + upcoming curated list)
 */
export async function fetchFeaturedMatches() {
  const token = await getToken();
  const res = await fetch(
    `${BASE}/cricket/${PROJECT_KEY}/featured-matches-2/`,
    {
      headers: { "rs-token": token },
    }
  );

  const json = await res.json();
  if (!res.ok || json.error) {
    throw new Error(json?.error?.msg || `Featured matches failed (${res.status})`);
  }

  return json?.data?.matches || json?.matches || [];
}

/**
 * Map Roanuz match object → our app match shape
 */
export function mapRoanuzMatch(m) {
  const teams = m.teams || {};
  const teamA = teams.a || teams.A || {};
  const teamB = teams.b || teams.B || {};

  const statusRaw = (m.play_status || m.playStatus || m.status || "").toLowerCase();
  let status = "upcoming";
  if (statusRaw.includes("live") || statusRaw === "started" || statusRaw === "in_progress") {
    status = "live";
  } else if (
    statusRaw.includes("complete") ||
    statusRaw.includes("finished") ||
    statusRaw === "result"
  ) {
    status = "completed";
  }

  const startAt = m.start_at || m.startAt || m.start_time;
  let startTime = "";
  let timeLeft = "";

  if (startAt) {
    try {
      const d = new Date(typeof startAt === "number" ? startAt * 1000 : startAt);
      startTime = d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      const diff = d.getTime() - Date.now();
      if (status === "live") {
        timeLeft = "LIVE";
      } else if (diff > 0) {
        const h = Math.floor(diff / 3600000);
        const min = Math.floor((diff % 3600000) / 60000);
        timeLeft = h > 0 ? `${h}h ${min}m` : `${min}m`;
      } else {
        timeLeft = status === "completed" ? "Finished" : "Starting soon";
      }
    } catch {
      startTime = String(startAt);
    }
  }

  const series =
    m.tournament?.name ||
    m.tour?.name ||
    m.sub_title ||
    m.subTitle ||
    m.name ||
    "Cricket Match";

  return {
    id: m.key || m.match_key || m.id || String(Math.random()),
    series,
    teamA: {
      code: teamA.code || teamA.short_name || teamA.name?.slice(0, 3)?.toUpperCase() || "T1",
      name: teamA.name || teamA.full_name || "Team A",
      flag: teamA.flag || teamA.logo || "🏏",
    },
    teamB: {
      code: teamB.code || teamB.short_name || teamB.name?.slice(0, 3)?.toUpperCase() || "T2",
      name: teamB.name || teamB.full_name || "Team B",
      flag: teamB.flag || teamB.logo || "🏏",
    },
    timeLeft,
    startTime,
    prize: "Mega Contest",
    lineups: Boolean(m.lineups_out || m.lineupsOut),
    lineupNote: m.lineups_out ? "Lineups out" : "",
    status,
    raw: m,
  };
}
