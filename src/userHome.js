import { sports, promoCards, matches as staticMatches } from "./data.js";
import {
  seedIfEmpty, getMatches, getContests, getPlayers, getWallet,
  joinContest, saveTeam, getTeams, getLeaderboard,
  requestWithdraw, getWithdrawals, addMoney, getTransactions
} from "./store.js";

const API_BASE = "https://cricketbet-qdon.onrender.com";

const icon = (name) => {
  const paths = {
    home: '<path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    wallet: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
    account: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    admin: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/>',
    fire: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ""}</svg>`;
};

function findMatch(matchId) {
  return getMatches().find((m) => m.id === matchId) || null;
}
function findContests(matchId) {
  return getContests(matchId) || [];
}
function findContest(contestId, matchId) {
  return getContests().find((c) => c.id === contestId) || null;
}

function matchCard(m) {
  const isLive = m.status === "live";
  return `
    <article class="match-card ${isLive ? "live" : ""}" data-id="${m.id}">
      <div class="match-series">
        <span>${m.series || ""}</span>
        ${isLive ? `<span class="live-badge">LIVE</span>` : ""}
      </div>
      <div class="match-body">
        <div class="team team-a">
          <span class="flag">${m.teamA?.flag || "🏏"}</span>
          <div><b>${m.teamA?.code || "?"}</b><small>${m.teamA?.name || ""}</small></div>
        </div>
        <div class="match-meta">
          <span class="timer">${isLive ? "LIVE" : (m.timeLeft || m.status || "")}</span>
          <span class="start">${m.startTime || ""}</span>
        </div>
        <div class="team team-b">
          <div><b>${m.teamB?.code || "?"}</b><small>${m.teamB?.name || ""}</small></div>
          <span class="flag">${m.teamB?.flag || "🏏"}</span>
        </div>
      </div>
      <div class="match-footer">
        <span class="prize">${icon("fire")} Join Contest</span>
        <button class="btn-join-match" data-id="${m.id}" type="button">Join</button>
      </div>
    </article>`;
}

/** HOME */
export function renderUserHome(container, { user, onProfile, onOpenMatch, onMyMatches, onLive }) {
  seedIfEmpty();
  const matches = getMatches() || [];
  const phone = user?.phoneNumber || "";
  const wallet = getWallet(phone);

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-profile" type="button">${icon("account")}</button>
        <div class="hdr-logo">
          <span class="logo-mark">C11</span>
          <span class="logo-text">CRICKET<span>11</span></span>
        </div>
        <div class="hdr-actions">
          <button class="hdr-btn wallet-pill" type="button" id="btn-wallet">
            ${icon("wallet")} ₹${wallet.balance}
          </button>
        </div>
      </header>
      <nav class="sports-tabs">
        ${sports.map((s) => `
          <button class="sport-tab ${s.active ? "active" : ""}" type="button">${s.label}</button>
        `).join("")}
      </nav>
      <div class="promo-row">
        ${promoCards.map((p) => `
          <div class="promo-card" style="--promo:${p.color}"><b>${p.title}</b><span>${p.sub}</span></div>
        `).join("")}
      </div>
      <div class="section-head">
        <h2>Upcoming Matches</h2>
        <div class="section-actions"><span class="badge-off">Demo ₹${wallet.balance}</span></div>
      </div>
      <div class="match-list" id="match-list">
        ${matches.length ? matches.map(matchCard).join("") : `<p class="empty-matches">No matches. Admin se add karo.</p>`}
      </div>
      <nav class="bottom-nav">
        <button class="nav-item active" id="nav-home" type="button">${icon("home")}<span>Home</span></button>
        <button class="nav-item" id="nav-mymatches" type="button">${icon("trophy")}<span>My Matches</span></button>
        <button class="nav-item" id="nav-live" type="button">${icon("fire")}<span>Live</span></button>
        <button class="nav-item" id="nav-profile" type="button">${icon("account")}<span>Profile</span></button>
      </nav>
    </div>
  `;

  container.querySelector("#btn-profile")?.addEventListener("click", () => onProfile?.());
  container.querySelector("#nav-profile")?.addEventListener("click", () => onProfile?.());
  container.querySelector("#nav-mymatches")?.addEventListener("click", () => onMyMatches?.());
  container.querySelector("#nav-live")?.addEventListener("click", () => onLive?.());

  container.querySelectorAll(".btn-join-match, .match-card").forEach((el) => {
    el.addEventListener("click", (e) => {
      const id = el.dataset.id || el.closest(".match-card")?.dataset.id;
      if (id) onOpenMatch?.(id);
    });
  });
}

/** MY MATCHES */
export function renderMyMatches(container, { user, onBack, onOpenMatch, onOpenTeam }) {
  const phone = user?.phoneNumber || "";
  const teams = getTeams(phone);
  const matchIds = [...new Set(teams.map((t) => t.matchId))];
  const myMatches = getMatches().filter((m) => matchIds.includes(m.id));

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
        <div class="hdr-logo"><span class="logo-text">My Matches</span></div>
        <div class="hdr-actions"></div>
      </header>
      <div class="section-head" style="padding:12px 16px">
        <h2>My Matches</h2>
        <small>${myMatches.length} matches</small>
      </div>
      <div class="match-list">
        ${myMatches.length
          ? myMatches.map(matchCard).join("")
          : `<p class="empty-matches">Abhi tak koi team nahi banayi. Home se match join karo.</p>`}
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
  container.querySelectorAll(".match-card").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.id;
      if (!id) return;
      const teams = getTeams(phone);
      const team = teams.find((t) => t.matchId === id);
      if (team && onOpenTeam) onOpenTeam(id, team.contestId);
      else onOpenMatch?.(id);
    });
  });
}

/** LIVE */
export function renderLive(container, { user, onBack, onOpenMatch }) {
  const matches = getMatches().filter((m) => m.status === "live");
  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
        <div class="hdr-logo"><span class="logo-text">Live</span></div>
        <div class="hdr-actions"></div>
      </header>
      <div class="section-head" style="padding:12px 16px">
        <h2>Live Matches</h2>
        <small>${matches.length} live</small>
      </div>
      <div class="match-list">
        ${matches.length
          ? matches.map(matchCard).join("")
          : `<p class="empty-matches">Abhi koi live match nahi hai.</p>`}
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
  container.querySelectorAll(".match-card").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.id;
      if (id) onOpenMatch?.(id);
    });
  });
}

/** MY TEAM — Dream11 style player cards + Edit Team button */
export function renderMyTeam(container, { matchId, contestId, user, onBack, onEditTeam }) {
  const match = findMatch(matchId);
  const contest = findContest(contestId, matchId);
  const phone = user?.phoneNumber || "";
  const teams = getTeams(phone, contestId);
  const team = teams.find((t) => t.matchId === matchId);
  const players = getPlayers(matchId);
  const pMap = Object.fromEntries(players.map((p) => [p.id, p]));

  if (!team) {
    container.innerHTML = `
      <div class="app-shell">
        <header class="app-header">
          <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
          <div class="hdr-logo"><span class="logo-text">My Team</span></div>
        </header>
        <p class="empty-matches">Team nahi mili. Pehle contest join karo.</p>
      </div>`;
    container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
    return;
  }

  const board = getLeaderboard(contestId);
  const myRank = board.find((r) => r.userPhone === phone) || null;
  const totalEntries = board.length;
  const rank = myRank?.rank || "—";
  const totalPoints = team.points || 0;

  let winning = 0;
  if (rank === 1) winning = contest?.firstPrize || 0;
  else if (rank === 2) winning = Math.round((contest?.prizePool || 0) * 0.2);
  else if (rank === 3) winning = Math.round((contest?.prizePool || 0) * 0.1);

  // ✅ Match start hone se pehle edit allowed
  const now = Date.now();
  const startAt = match?.startAt || 0;
  const isLocked = startAt > 0 && now >= startAt;

  const roleOrder = ["WK", "BAT", "AR", "BOWL"];
  const roleLabel = { WK: "Wicket-Keeper", BAT: "Batsmen", AR: "All-Rounders", BOWL: "Bowlers" };

  function playerCard(pid) {
    const p = pMap[pid];
    if (!p) return "";
    const isC = pid === team.captainId;
    const isVC = pid === team.vcId;
    const isPlaying = p.playing !== false;
    const mult = isC ? 2 : isVC ? 1.5 : 1;
    const finalPts = +((p.points || 0) * mult).toFixed(1);
    return `
      <div class="pcard ${isC ? "pcard-c" : isVC ? "pcard-vc" : ""} ${!isPlaying ? "pcard-dnp" : ""}">
        <div class="pcard-top">
          <span class="pcard-team">${p.team}</span>
          ${!isPlaying ? `<span class="pcard-badge dnp">DNP</span>` : ""}
          ${isC ? `<span class="pcard-badge c">C</span>` : isVC ? `<span class="pcard-badge vc">VC</span>` : ""}
        </div>
        <div class="pcard-name">${p.name}</div>
        <div class="pcard-role">${p.role}</div>
        <div class="pcard-pts">${finalPts} <small>pts</small></div>
        <div class="pcard-base">${isPlaying ? "Playing" : "Did not play"}</div>
      </div>`;
  }

  const sections = roleOrder.map((role) => {
    const ids = (team.playerIds || []).filter((pid) => pMap[pid]?.role === role);
    if (!ids.length) return "";
    return `
      <div class="pcard-section">
        <div class="pcard-section-head">
          <span>${roleLabel[role]}</span>
          <small>${ids.length}</small>
        </div>
        <div class="pcard-grid">
          ${ids.map(playerCard).join("")}
        </div>
      </div>`;
  }).join("");

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
        <div class="hdr-logo"><span class="logo-text">My Team</span></div>
        <div class="hdr-actions"><span class="wallet-pill">₹${getWallet(phone).balance}</span></div>
      </header>

      <div class="section-head" style="padding:12px 16px">
        <h2>${match?.teamA?.code || ""} vs ${match?.teamB?.code || ""}</h2>
        <small>${contest?.name || ""}</small>
      </div>

      <div class="myteam-summary">
        <div class="mt-stat">
          <small>Total Points</small>
          <b style="color:#f5c518">${totalPoints}</b>
        </div>
        <div class="mt-stat">
          <small>Rank</small>
          <b>${rank} / ${totalEntries}</b>
        </div>
        <div class="mt-stat">
          <small>Winning</small>
          <b style="color:${winning > 0 ? "#4caf50" : "#aaa"}">₹${winning}</b>
        </div>
      </div>

      ${!isLocked && onEditTeam ? `
        <div style="padding:0 16px 12px">
          <button type="button" class="btn-add" id="btn-edit-team" style="width:100%;background:#1a237e;color:#fff;padding:12px;font-size:14px">
            ✏️ Edit Team
          </button>
        </div>` : `
        <div style="padding:0 16px 12px">
          <p class="admin-hint" style="color:#e53935;text-align:center;font-size:12px">
            ⏰ Match start ho chuka hai — team edit nahi kar sakte
          </p>
        </div>`}

      <div class="pcard-wrapper">
        ${sections}
      </div>

      <div class="score-card" style="margin:12px 16px 24px">
        <h4 class="score-title">🏆 Leaderboard (Top 5)</h4>
        <div class="score-table-wrap">
          <table class="score-table">
            <thead>
              <tr><th>Rank</th><th>User</th><th>Points</th></tr>
            </thead>
            <tbody>
              ${board.slice(0, 5).map((r) => `
                <tr style="${r.userPhone === phone ? "background:#2a2340" : ""}">
                  <td><b>#${r.rank}</b></td>
                  <td>${r.userPhone === phone ? "You" : "User " + (r.userPhone || "").slice(-4)}</td>
                  <td><b style="color:#f5c518">${r.points}</b></td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
  container.querySelector("#btn-edit-team")?.addEventListener("click", () => {
    onEditTeam?.(matchId, contestId);
  });
}

/** EDIT TEAM — match start hone se pehle team update */
export function renderEditTeam(container, { matchId, contestId, user, onBack, onSaved }) {
  const match = findMatch(matchId);
  const contest = findContest(contestId, matchId);
  const phone = user?.phoneNumber || "";
  const players = getPlayers(matchId);

  const existingTeam = getTeams(phone, contestId).find((t) => t.matchId === matchId);
  if (!existingTeam) {
    container.innerHTML = `
      <div class="app-shell">
        <header class="app-header">
          <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
          <div class="hdr-logo"><span class="logo-text">Edit Team</span></div>
        </header>
        <p class="empty-matches">Team nahi mili.</p>
      </div>`;
    container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
    return;
  }

  const now = Date.now();
  const startAt = match?.startAt || 0;
  const isLocked = startAt > 0 && now >= startAt;

  if (isLocked) {
    container.innerHTML = `
      <div class="app-shell">
        <header class="app-header">
          <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
          <div class="hdr-logo"><span class="logo-text">Edit Team</span></div>
        </header>
        <p class="empty-matches">⏰ Match start ho chuka hai — team edit nahi kar sakte.</p>
      </div>`;
    container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
    return;
  }

  let selected = new Set(existingTeam.playerIds || []);
  let captainId = existingTeam.captainId;
  let vcId = existingTeam.vcId;
  const MAX = 11;
  const MAX_CREDITS = 100;

  function creditsUsed() {
    return players.filter((p) => selected.has(p.id)).reduce((s, p) => s + (p.credits || 0), 0);
  }
  function roleCount(role) {
    return players.filter((p) => selected.has(p.id) && p.role === role).length;
  }
  function teamCount(team) {
    return players.filter((p) => selected.has(p.id) && p.team === team).length;
  }

  function render() {
    const used = creditsUsed();
    container.innerHTML = `
      <div class="app-shell team-builder">
        <header class="app-header">
          <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
          <div class="hdr-logo"><span class="logo-text">Edit Team</span></div>
          <div class="hdr-actions"><span class="wallet-pill">${selected.size}/11 · ${used.toFixed(1)}cr</span></div>
        </header>
        <div class="tb-rules">
          <span>WK ${roleCount("WK")}</span>
          <span>BAT ${roleCount("BAT")}</span>
          <span>AR ${roleCount("AR")}</span>
          <span>BOWL ${roleCount("BOWL")}</span>
          <span>${match?.teamA?.code} ${teamCount(match?.teamA?.code)}</span>
          <span>${match?.teamB?.code} ${teamCount(match?.teamB?.code)}</span>
        </div>
        <div class="player-pick-list">
          ${players.map((p) => {
            const on = selected.has(p.id);
            const isC = captainId === p.id;
            const isVC = vcId === p.id;
            return `
            <div class="player-pick ${on ? "selected" : ""}" data-id="${p.id}">
              <div class="pp-left">
                <b>${p.name}</b>
                <small>${p.role} · ${p.team} · ${p.credits}cr</small>
              </div>
              <div class="pp-right">
                ${on ? `
                  <button type="button" class="chip-c ${isC ? "on" : ""}" data-c="${p.id}">C</button>
                  <button type="button" class="chip-vc ${isVC ? "on" : ""}" data-vc="${p.id}">VC</button>
                ` : ""}
                <button type="button" class="pp-toggle" data-id="${p.id}">${on ? "−" : "+"}</button>
              </div>
            </div>`;
          }).join("") || `<p class="empty-matches">No players. Admin se lineup add karo.</p>`}
        </div>
        <div class="tb-footer">
          <button class="btn-primary" id="btn-save-team" type="button" ${selected.size !== 11 ? "disabled" : ""}>
            ${selected.size === 11 ? "Save Team" : `Select ${11 - selected.size} more`}
          </button>
        </div>
      </div>
    `;

    container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());

    container.querySelectorAll(".pp-toggle").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        if (selected.has(id)) {
          selected.delete(id);
          if (captainId === id) captainId = null;
          if (vcId === id) vcId = null;
        } else {
          if (selected.size >= MAX) return alert("Max 11 players");
          const p = players.find((x) => x.id === id);
          if (creditsUsed() + (p?.credits || 0) > MAX_CREDITS) return alert("Credits limit 100");
          if (teamCount(p.team) >= 7) return alert("Max 7 from one team");
          selected.add(id);
        }
        render();
      });
    });

    container.querySelectorAll(".chip-c").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        captainId = btn.dataset.c;
        if (vcId === captainId) vcId = null;
        render();
      });
    });
    container.querySelectorAll(".chip-vc").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        vcId = btn.dataset.vc;
        if (captainId === vcId) captainId = null;
        render();
      });
    });

    container.querySelector("#btn-save-team")?.addEventListener("click", () => {
      if (selected.size !== 11) return alert("Select 11 players");
      if (!captainId) return alert("Select Captain");
      if (!vcId) return alert("Select Vice Captain");

      saveTeam({
        ...existingTeam,
        playerIds: [...selected],
        captainId,
        vcId
      });

      alert("✅ Team updated!");
      onSaved?.();
    });
  }

  render();
}

/** CONTESTS */
export function renderContests(container, { matchId, user, onBack, onJoinContest }) {
  const match = findMatch(matchId);
  const contests = findContests(matchId);
  const phone = user?.phoneNumber || "";
  const wallet = getWallet(phone);

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
        <div class="hdr-logo"><span class="logo-text">${match?.teamA?.code || ""} vs ${match?.teamB?.code || ""}</span></div>
        <div class="hdr-actions"><span class="wallet-pill">₹${wallet.balance}</span></div>
      </header>
      <div class="section-head" style="padding:12px 16px">
        <h2>Contests</h2>
        <small>${match?.series || ""}</small>
      </div>
      <div class="contest-list">
        ${contests.length ? contests.map((c) => `
          <div class="contest-card" data-id="${c.id}">
            <div class="cc-top">
              <b>${c.name}</b>
              <span class="cc-prize">₹${(c.prizePool || 0).toLocaleString("en-IN")}</span>
            </div>
            <div class="cc-mid">
              <span>1st: ₹${(c.firstPrize || 0).toLocaleString("en-IN")}</span>
              <span>${c.filled || 0}/${c.spots} spots</span>
            </div>
            <div class="cc-bar"><div class="cc-fill" style="width:${Math.min(100, ((c.filled || 0) / c.spots) * 100)}%"></div></div>
            <button class="btn-join-contest" data-id="${c.id}" type="button">
              Join ₹${c.entryFee}
            </button>
          </div>
        `).join("") : `<p class="empty-matches">No contests. Admin se add karo.</p>`}
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
  container.querySelectorAll(".btn-join-contest").forEach((btn) => {
    btn.addEventListener("click", () => onJoinContest?.(btn.dataset.id, matchId));
  });
}

/** TEAM BUILDER */
export function renderTeamBuilder(container, { matchId, contestId, user, onBack, onTeamSaved }) {
  const match = findMatch(matchId);
  const contest = findContest(contestId, matchId);
  const players = getPlayers(matchId);
  const phone = user?.phoneNumber || "";

  let selected = new Set();
  let captainId = null;
  let vcId = null;
  const MAX = 11;
  const MAX_CREDITS = 100;

  function creditsUsed() {
    return players.filter((p) => selected.has(p.id)).reduce((s, p) => s + (p.credits || 0), 0);
  }
  function roleCount(role) {
    return players.filter((p) => selected.has(p.id) && p.role === role).length;
  }
  function teamCount(team) {
    return players.filter((p) => selected.has(p.id) && p.team === team).length;
  }

  function render() {
    const used = creditsUsed();
    container.innerHTML = `
      <div class="app-shell team-builder">
        <header class="app-header">
          <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
          <div class="hdr-logo"><span class="logo-text">Create Team</span></div>
          <div class="hdr-actions"><span class="wallet-pill">${selected.size}/11 · ${used.toFixed(1)}cr</span></div>
        </header>
        <div class="tb-rules">
          <span>WK ${roleCount("WK")}</span>
          <span>BAT ${roleCount("BAT")}</span>
          <span>AR ${roleCount("AR")}</span>
          <span>BOWL ${roleCount("BOWL")}</span>
          <span>${match?.teamA?.code} ${teamCount(match?.teamA?.code)}</span>
          <span>${match?.teamB?.code} ${teamCount(match?.teamB?.code)}</span>
        </div>
        <div class="player-pick-list">
          ${players.map((p) => {
            const on = selected.has(p.id);
            const isC = captainId === p.id;
            const isVC = vcId === p.id;
            return `
            <div class="player-pick ${on ? "selected" : ""}" data-id="${p.id}">
              <div class="pp-left">
                <b>${p.name}</b>
                <small>${p.role} · ${p.team} · ${p.credits}cr</small>
              </div>
              <div class="pp-right">
                ${on ? `
                  <button type="button" class="chip-c ${isC ? "on" : ""}" data-c="${p.id}">C</button>
                  <button type="button" class="chip-vc ${isVC ? "on" : ""}" data-vc="${p.id}">VC</button>
                ` : ""}
                <button type="button" class="pp-toggle" data-id="${p.id}">${on ? "−" : "+"}</button>
              </div>
            </div>`;
          }).join("") || `<p class="empty-matches">No players. Admin se lineup add karo.</p>`}
        </div>
        <div class="tb-footer">
          <button class="btn-primary" id="btn-save-team" type="button" ${selected.size !== 11 ? "disabled" : ""}>
            ${selected.size === 11 ? "Join Contest ₹" + (contest?.entryFee || 0) : `Select ${11 - selected.size} more`}
          </button>
        </div>
      </div>
    `;

    container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());

    container.querySelectorAll(".pp-toggle").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        if (selected.has(id)) {
          selected.delete(id);
          if (captainId === id) captainId = null;
          if (vcId === id) vcId = null;
        } else {
          if (selected.size >= MAX) return alert("Max 11 players");
          const p = players.find((x) => x.id === id);
          if (creditsUsed() + (p?.credits || 0) > MAX_CREDITS) return alert("Credits limit 100");
          if (teamCount(p.team) >= 7) return alert("Max 7 from one team");
          selected.add(id);
        }
        render();
      });
    });

    container.querySelectorAll(".chip-c").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        captainId = btn.dataset.c;
        if (vcId === captainId) vcId = null;
        render();
      });
    });
    container.querySelectorAll(".chip-vc").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        vcId = btn.dataset.vc;
        if (captainId === vcId) captainId = null;
        render();
      });
    });

    container.querySelector("#btn-save-team")?.addEventListener("click", () => {
      if (selected.size !== 11) return alert("Select 11 players");
      if (!captainId) return alert("Select Captain");
      if (!vcId) return alert("Select Vice Captain");

      const team = saveTeam({
        userPhone: phone,
        matchId,
        contestId,
        playerIds: [...selected],
        captainId,
        vcId,
        points: 0
      });

      const res = joinContest({
        userPhone: phone,
        contestId,
        teamId: team.id,
        entryFee: contest?.entryFee || 0
      });

      if (!res.ok) {
        alert(res.msg || "Join failed");
        return;
      }
      alert(`Joined! Wallet: ₹${res.wallet.balance}`);
      onTeamSaved?.(res);
    });
  }

  render();
}

/** WALLET */
export function renderWallet(container, { user, onBack, onAddMoney, onWithdraw }) {
  const phone = user?.phoneNumber || "";
  const wallet = getWallet(phone);
  const withdrawals = getWithdrawals(phone);
  const transactions = getTransactions(phone).slice(-10).reverse();

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
        <div class="hdr-logo"><span class="logo-text">My Wallet</span></div>
        <div class="hdr-actions"></div>
      </header>
      <div class="wallet-hero">
        <small>Total Balance</small>
        <b>₹${wallet.balance}</b>
        <div class="wallet-breakdown">
          <div><small>Winnings</small><b>₹${wallet.winnings}</b></div>
          <div><small>Bonus</small><b>₹${wallet.bonus}</b></div>
        </div>
      </div>
      <div class="wallet-actions">
        <button type="button" class="btn-add" id="btn-add-money" style="flex:1">＋ Add Money</button>
        <button type="button" class="btn-add" id="btn-withdraw" style="flex:1;background:#1e7a3a">↓ Withdraw</button>
      </div>
      ${withdrawals.length ? `
        <div class="score-card" style="margin:12px 16px">
          <h4 class="score-title">Withdrawal Requests</h4>
          <div class="score-table-wrap">
            <table class="score-table">
              <thead><tr><th>Amount</th><th>UPI</th><th>Status</th></tr></thead>
              <tbody>
                ${withdrawals.slice().reverse().map((r) => `
                  <tr>
                    <td><b>₹${r.amount}</b></td>
                    <td>${r.upiId}</td>
                    <td><span style="color:${r.status === "paid" ? "#4caf50" : "#f5c518"}">${r.status}</span></td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>` : ""}
      <div class="score-card" style="margin:12px 16px 24px">
        <h4 class="score-title">Recent Transactions</h4>
        <div class="score-table-wrap">
          <table class="score-table">
            <thead><tr><th>Type</th><th>Amount</th><th>Note</th></tr></thead>
            <tbody>
              ${transactions.length ? transactions.map((t) => `
                <tr>
                  <td>${t.type}</td>
                  <td style="color:${t.type === "join" || t.type === "withdraw" ? "#e53935" : "#4caf50"}">
                    ${t.type === "join" || t.type === "withdraw" ? "-" : "+"}₹${t.amount}
                  </td>
                  <td>${t.note || ""}</td>
                </tr>`).join("") : `<tr><td colspan="3">No transactions yet</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
  container.querySelector("#btn-add-money")?.addEventListener("click", () => onAddMoney?.());
  container.querySelector("#btn-withdraw")?.addEventListener("click", () => onWithdraw?.());
}

/** WITHDRAW */
export function renderWithdraw(container, { user, onBack }) {
  const phone = user?.phoneNumber || "";
  const wallet = getWallet(phone);

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
        <div class="hdr-logo"><span class="logo-text">Withdraw</span></div>
        <div class="hdr-actions"></div>
      </header>
      <div class="wallet-hero">
        <small>Available Winnings</small>
        <b>₹${wallet.winnings}</b>
      </div>
      <div class="admin-form" style="padding:16px">
        <label style="font-size:12px;color:#aaa">Amount (₹)</label>
        <input id="wd-amount" type="number" min="1" placeholder="e.g. 500"
          style="width:100%;padding:12px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;margin:6px 0 12px"/>
        <label style="font-size:12px;color:#aaa">UPI ID</label>
        <input id="wd-upi" type="text" placeholder="name@upi"
          style="width:100%;padding:12px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;margin:6px 0 16px"/>
        <button type="button" class="btn-add" id="btn-submit-withdraw" style="width:100%">Request Withdraw</button>
        <p id="wd-msg" style="margin-top:10px;font-size:13px"></p>
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
  container.querySelector("#btn-submit-withdraw")?.addEventListener("click", async () => {
    const amount = +container.querySelector("#wd-amount").value || 0;
    const upiId = container.querySelector("#wd-upi").value.trim();
    const msg = container.querySelector("#wd-msg");

    if (amount <= 0) { msg.textContent = "❌ Invalid amount"; msg.style.color = "#e53935"; return; }
    if (amount > wallet.winnings) { msg.textContent = "❌ Insufficient winnings"; msg.style.color = "#e53935"; return; }
    if (!upiId || !upiId.includes("@")) { msg.textContent = "❌ Enter valid UPI ID"; msg.style.color = "#e53935"; return; }

    msg.textContent = "⏳ Processing withdraw...";
    msg.style.color = "#f5c518";

    try {
      const res = await fetch(`${API_BASE}/api/withdraw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, upiId, phone })
      });
      const data = await res.json();

      if (data.success) {
        requestWithdraw(phone, amount, upiId);
        msg.textContent = `✅ Withdraw initiated! Payout ID: ${data.payoutId}`;
        msg.style.color = "#4caf50";
        setTimeout(() => onBack?.(), 2000);
      } else {
        msg.textContent = `❌ ${data.error || "Withdraw failed"}`;
        msg.style.color = "#e53935";
      }
    } catch (err) {
      msg.textContent = `❌ Server error: ${err.message}`;
      msg.style.color = "#e53935";
    }
  });
}

/** ADD MONEY */
export function renderAddMoney(container, { user, onBack }) {
  const phone = user?.phoneNumber || "";
  const wallet = getWallet(phone);

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
        <div class="hdr-logo"><span class="logo-text">Add Money</span></div>
        <div class="hdr-actions"></div>
      </header>
      <div class="wallet-hero">
        <small>Current Balance</small>
        <b>₹${wallet.balance}</b>
      </div>
      <div class="admin-form" style="padding:16px">
        <label style="font-size:12px;color:#aaa">Amount (₹)</label>
        <input id="am-amount" type="number" min="1" placeholder="e.g. 100"
          style="width:100%;padding:12px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;margin:6px 0 16px"/>
        <div style="display:flex;gap:8px;margin-bottom:16px">
          <button type="button" class="quick-amt" data-amt="100" style="flex:1;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;cursor:pointer">₹100</button>
          <button type="button" class="quick-amt" data-amt="500" style="flex:1;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;cursor:pointer">₹500</button>
          <button type="button" class="quick-amt" data-amt="1000" style="flex:1;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;cursor:pointer">₹1000</button>
        </div>
        <button type="button" class="btn-add" id="btn-submit-add" style="width:100%">Pay with Razorpay</button>
        <p id="am-msg" style="margin-top:10px;font-size:13px"></p>
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
  container.querySelectorAll(".quick-amt").forEach((btn) => {
    btn.onclick = () => { container.querySelector("#am-amount").value = btn.dataset.amt; };
  });

  container.querySelector("#btn-submit-add")?.addEventListener("click", async () => {
    const amount = +container.querySelector("#am-amount").value || 0;
    const msg = container.querySelector("#am-msg");

    if (amount <= 0) { msg.textContent = "❌ Invalid amount"; msg.style.color = "#e53935"; return; }

    msg.textContent = "⏳ Creating order...";
    msg.style.color = "#f5c518";

    try {
      const res = await fetch(`${API_BASE}/api/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, phone })
      });
      const order = await res.json();

      if (!order.orderId) {
        msg.textContent = `❌ ${order.error || "Order failed"}`;
        msg.style.color = "#e53935";
        return;
      }

      msg.textContent = "⏳ Opening Razorpay...";

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "Cricket 11",
        description: `Add ₹${amount} to wallet`,
        handler: async (response) => {
          const verify = await fetch(`${API_BASE}/api/verify-payment`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
          });
          const vData = await verify.json();

          if (vData.success) {
            addMoney(phone, amount);
            msg.textContent = `✅ ₹${amount} added! Balance: ₹${getWallet(phone).balance}`;
            msg.style.color = "#4caf50";
            setTimeout(() => onBack?.(), 2000);
          } else {
            msg.textContent = `❌ Payment verification failed`;
            msg.style.color = "#e53935";
          }
        },
        prefill: {
          contact: phone.replace("+91", "")
        },
        theme: { color: "#f5c518" }
      };

      if (typeof Razorpay === "undefined") {
        msg.textContent = "❌ Razorpay checkout script not loaded. Add it to index.html";
        msg.style.color = "#e53935";
        return;
      }

      const rzp = new Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        msg.textContent = `❌ Payment failed: ${resp.error?.description || "Unknown"}`;
        msg.style.color = "#e53935";
      });
      rzp.open();
    } catch (err) {
      msg.textContent = `❌ Server error: ${err.message}`;
      msg.style.color = "#e53935";
    }
  });
}

/** PROFILE */
export function renderUserProfile(container, { user, isAdminUser, onLogout, onAdmin, onBack, onWallet }) {
  const phone = user?.phoneNumber || "—";
  const displayPhone = String(phone).replace("+91", "+91 ");
  const wallet = getWallet(phone);

  container.innerHTML = `
    <div class="app-shell profile-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">←</button>
        <div class="hdr-logo"><span class="logo-text">Profile</span></div>
        <div class="hdr-actions"></div>
      </header>
      <div class="profile-body">
        <div class="profile-hero-card">
          <div class="p-avatar">C11</div>
          <div>
            <b>Cricket 11 Member</b>
            <small>${displayPhone}</small>
          </div>
          <span class="verified">VERIFIED</span>
        </div>
        <div class="wallet-card">
          <div><small>Balance</small><b>₹${wallet.balance}</b></div>
          <div><small>Winnings</small><b>₹${wallet.winnings}</b></div>
          <div><small>Bonus</small><b>₹${wallet.bonus}</b></div>
        </div>
        <div class="profile-menu">
          ${isAdminUser ? `
            <button class="menu-item admin" id="btn-admin" type="button">
              ${icon("admin")}<span>Admin Panel</span><span class="chev">→</span>
            </button>` : ""}
          <button class="menu-item" id="btn-wallet" type="button">
            ${icon("wallet")}<span>My Wallet</span><span class="chev">→</span>
          </button>
          <button class="menu-item" type="button">
            ${icon("trophy")}<span>My Contests</span><span class="chev">→</span>
          </button>
          <button class="menu-item danger" id="btn-logout" type="button">
            ${icon("logout")}<span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
  container.querySelector("#btn-logout")?.addEventListener("click", () => onLogout?.());
  container.querySelector("#btn-admin")?.addEventListener("click", () => onAdmin?.());
  container.querySelector("#btn-wallet")?.addEventListener("click", () => onWallet?.());
}