import {
  getMatches, saveMatch, deleteMatch,
  getPlayers, savePlayersBulk, savePlayer, deletePlayer,
  getContests, saveContest, deleteContest,
  updatePlayerStats, POINT_RULES, getWallet, updateWallet, addWinnings,
  refundMatch, recalcMatchTeams
} from "./store.js";

const icon = (name) => {
  const paths = {
    back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    match: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    money: '<line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    wallet: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ""}</svg>`;
};

function loadAllUsers() {
  const wallets = JSON.parse(localStorage.getItem("c11_wallets") || "{}");
  return Object.keys(wallets).map((phone) => ({ phone, wallet: wallets[phone] }));
}
function loadAllWithdrawals() {
  return JSON.parse(localStorage.getItem("c11_withdrawals") || "[]");
}
function saveAllWithdrawals(list) {
  localStorage.setItem("c11_withdrawals", JSON.stringify(list));
}
function loadAllTransactions(phone) {
  const all = JSON.parse(localStorage.getItem("c11_transactions") || "[]");
  return phone ? all.filter((t) => t.userPhone === phone) : all;
}

export function renderAdmin(container, { user, onBack, onLogout }) {
  const matches = getMatches();
  const liveCount = matches.filter((m) => m.status === "live").length;
  const upcoming = matches.filter((m) => m.status === "upcoming").length;
  let currentInnings = 1;

  container.innerHTML = `
    <div class="admin-shell">
      <header class="admin-header">
        <button class="admin-back" id="admin-back" type="button">${icon("back")} Back</button>
        <div class="admin-title">
          <span class="admin-badge">ADMIN</span>
          <b>Control Panel</b>
        </div>
        <button class="admin-out" id="admin-logout" type="button">${icon("logout")}</button>
      </header>

      <div class="admin-stats">
        <div class="a-stat"><span class="a-num">${upcoming}</span><span class="a-label">Upcoming</span></div>
        <div class="a-stat"><span class="a-num">${liveCount}</span><span class="a-label">Live</span></div>
        <div class="a-stat"><span class="a-num">${getContests().length}</span><span class="a-label">Contests</span></div>
        <div class="a-stat"><span class="a-num">${loadAllUsers().length}</span><span class="a-label">Users</span></div>
      </div>

      <div class="admin-tiles">
        <button class="admin-tile active" data-panel="matches" type="button">${icon("match")}<span>Matches</span></button>
        <button class="admin-tile" data-panel="players" type="button">${icon("users")}<span>Players</span></button>
        <button class="admin-tile" data-panel="points" type="button">${icon("money")}<span>Live Points</span></button>
        <button class="admin-tile" data-panel="contests" type="button">${icon("money")}<span>Contests</span></button>
        <button class="admin-tile" data-panel="users" type="button">${icon("users")}<span>Users</span></button>
        <button class="admin-tile" data-panel="withdrawals" type="button">${icon("wallet")}<span>Withdrawals</span></button>
      </div>

      <section class="admin-panel" id="panel-matches">
        <div class="panel-head">
          <h3>All Matches</h3>
          <button class="btn-add" type="button" id="btn-add-match">${icon("plus")} Add Match</button>
        </div>
        <div class="admin-match-list" id="match-list-admin"></div>
      </section>

      <section class="admin-panel" id="panel-players" hidden>
        <div class="panel-head"><h3>Players / Lineup</h3></div>
        <div class="admin-form">
          <label>Select Match</label>
          <select id="player-match-select"></select>
          <div id="player-editor"></div>
        </div>
      </section>

      <section class="admin-panel" id="panel-points" hidden>
        <div class="panel-head"><h3>Live Points Update</h3></div>
        <div class="admin-form">
          <label>Select Match</label>
          <select id="points-match-select"></select>
          <div style="display:flex;gap:8px;margin:12px 0;flex-wrap:wrap">
            <button type="button" class="btn-add" id="btn-inn-1" style="flex:1">1st Innings</button>
            <button type="button" class="btn-add" id="btn-inn-2" style="flex:1;background:#333">2nd Innings</button>
          </div>
          <p class="admin-hint" id="inn-info" style="margin:0 0 12px"></p>
          <div id="points-editor"></div>
        </div>
      </section>

      <section class="admin-panel" id="panel-contests" hidden>
        <div class="panel-head">
          <h3>Contests</h3>
          <button class="btn-add" type="button" id="btn-add-contest">${icon("plus")} Add Contest</button>
        </div>
        <div id="contest-list-admin"></div>
      </section>

      <section class="admin-panel" id="panel-users" hidden>
        <div class="panel-head"><h3>All Users — Full Access</h3></div>
        <div id="users-list-admin"></div>
      </section>

      <section class="admin-panel" id="panel-withdrawals" hidden>
        <div class="panel-head"><h3>Withdrawal Requests</h3></div>
        <div id="withdrawals-list-admin"></div>
      </section>
    </div>
  `;

  const matchListEl = container.querySelector("#match-list-admin");
  const playerSelect = container.querySelector("#player-match-select");
  const playerEditor = container.querySelector("#player-editor");
  const pointsSelect = container.querySelector("#points-match-select");
  const pointsEditor = container.querySelector("#points-editor");
  const contestListEl = container.querySelector("#contest-list-admin");
  const innInfo = container.querySelector("#inn-info");
  const usersListEl = container.querySelector("#users-list-admin");
  const withdrawalsListEl = container.querySelector("#withdrawals-list-admin");

  /* ========== USERS — date-wise history ========== */
  function refreshUsers() {
    const users = loadAllUsers();
    if (!users.length) {
      usersListEl.innerHTML = `<p class="empty-matches">No users yet.</p>`;
      return;
    }

    usersListEl.innerHTML = users.map((u) => {
      const tx = loadAllTransactions(u.phone);
      const wds = loadAllWithdrawals().filter((w) => w.userPhone === u.phone);
      const w = u.wallet;

      const grouped = {};
      tx.forEach((t) => {
        const d = new Date(t.at);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(t);
      });
      const dates = Object.keys(grouped).sort().reverse();

      return `
        <div class="admin-match-row" style="flex-direction:column;align-items:stretch;gap:8px;padding:14px 0">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div>
              <b>${u.phone}</b>
              <small style="display:block;color:#aaa">Balance: <span style="color:#4caf50">₹${w.balance}</span> · Winnings: <span style="color:#f5c518">₹${w.winnings}</span> · Bonus: ₹${w.bonus}</small>
            </div>
            <button type="button" class="am-edit user-detail-btn" data-phone="${u.phone}">View Details</button>
          </div>
          <div class="user-detail-panel" id="detail-${u.phone}" hidden>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px">
              <div class="user-stat"><small>Balance</small><b>₹${w.balance}</b></div>
              <div class="user-stat"><small>Winnings</small><b>₹${w.winnings}</b></div>
              <div class="user-stat"><small>Bonus</small><b>₹${w.bonus}</b></div>
            </div>
            <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
              <input type="number" class="user-add-amt" data-phone="${u.phone}" placeholder="Amount" style="width:90px;padding:6px;border-radius:6px;border:1px solid #444;background:#0d0a18;color:#fff"/>
              <button type="button" class="btn-add user-add-wallet" data-phone="${u.phone}">+ Add</button>
              <button type="button" class="btn-add user-deduct-wallet" data-phone="${u.phone}" style="background:#7a1f1f">− Deduct</button>
            </div>
            <div style="margin-top:12px">
              <b style="font-size:12px;color:#f5c518">Deposit / Withdraw History (Date-wise)</b>
              ${dates.length ? dates.map((date) => `
                <div style="margin-top:8px;background:#0d0a18;border-radius:8px;padding:8px">
                  <b style="font-size:11px;color:#aaa">${date}</b>
                  ${grouped[date].map((t) => `
                    <div style="font-size:11px;color:#ccc;padding:4px 0;border-bottom:1px solid #2a2340;display:flex;justify-content:space-between">
                      <span>${t.type}</span>
                      <span style="color:${t.type === "join" || t.type === "withdraw" ? "#e53935" : "#4caf50"}">
                        ${t.type === "join" || t.type === "withdraw" ? "-" : "+"}₹${t.amount}
                      </span>
                    </div>`).join("")}
                </div>`).join("") : `<p style="font-size:11px;color:#666">No transactions</p>`}
            </div>
            <div style="margin-top:10px">
              <b style="font-size:12px;color:#aaa">Withdrawals (${wds.length})</b>
              ${wds.length ? wds.map((wd) => `
                <div style="font-size:11px;color:#ccc;padding:4px 0;border-bottom:1px solid #2a2340">
                  ₹${wd.amount} → ${wd.upiId} · <span style="color:${wd.status === "paid" ? "#4caf50" : "#f5c518"}">${wd.status}</span>
                </div>`).join("") : `<p style="font-size:11px;color:#666">No withdrawals</p>`}
            </div>
          </div>
        </div>`;
    }).join("");

    usersListEl.querySelectorAll(".user-detail-btn").forEach((btn) => {
      btn.onclick = () => {
        const panel = usersListEl.querySelector(`#detail-${btn.dataset.phone}`);
        if (panel) panel.hidden = !panel.hidden;
      };
    });
    usersListEl.querySelectorAll(".user-add-wallet").forEach((btn) => {
      btn.onclick = () => {
        const phone = btn.dataset.phone;
        const amt = +usersListEl.querySelector(`.user-add-amt[data-phone="${phone}"]`).value || 0;
        if (amt <= 0) return alert("Enter valid amount");
        const w = getWallet(phone);
        w.balance = +(w.balance + amt).toFixed(2);
        updateWallet(phone, w);
        alert(`✅ ₹${amt} added to ${phone}`);
        refreshUsers();
      };
    });
    usersListEl.querySelectorAll(".user-deduct-wallet").forEach((btn) => {
      btn.onclick = () => {
        const phone = btn.dataset.phone;
        const amt = +usersListEl.querySelector(`.user-add-amt[data-phone="${phone}"]`).value || 0;
        if (amt <= 0) return alert("Enter valid amount");
        const w = getWallet(phone);
        if (amt > w.balance) return alert("Insufficient balance");
        w.balance = +(w.balance - amt).toFixed(2);
        updateWallet(phone, w);
        alert(`✅ ₹${amt} deducted from ${phone}`);
        refreshUsers();
      };
    });
  }

  /* ========== WITHDRAWALS ========== */
  function refreshWithdrawals() {
    const list = loadAllWithdrawals();
    if (!list.length) {
      withdrawalsListEl.innerHTML = `<p class="empty-matches">No withdrawal requests yet.</p>`;
      return;
    }

    withdrawalsListEl.innerHTML = list.slice().reverse().map((wd) => `
      <div class="admin-match-row" style="flex-wrap:wrap">
        <div class="am-main">
          <b>${wd.userPhone}</b>
          <small>₹${wd.amount} → ${wd.upiId} · ${new Date(wd.requestedAt).toLocaleString()}</small>
        </div>
        <div class="am-meta">
          <span class="am-time" style="color:${wd.status === "paid" ? "#4caf50" : wd.status === "rejected" ? "#e53935" : "#f5c518"}">${wd.status.toUpperCase()}</span>
        </div>
        <div class="am-actions">
          ${wd.status === "pending" ? `
            <button type="button" class="am-edit wd-approve" data-id="${wd.id}" style="background:#1e7a3a;color:#fff">Approve</button>
            <button type="button" class="am-del wd-reject" data-id="${wd.id}" style="color:#e53935">Reject</button>
          ` : ""}
        </div>
      </div>
    `).join("");

    withdrawalsListEl.querySelectorAll(".wd-approve").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("Approve this withdrawal?")) return;
        const list = loadAllWithdrawals();
        const i = list.findIndex((w) => w.id === btn.dataset.id);
        if (i >= 0) {
          list[i].status = "paid";
          saveAllWithdrawals(list);
          refreshWithdrawals();
          refreshUsers();
        }
      };
    });

    withdrawalsListEl.querySelectorAll(".wd-reject").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("Reject this withdrawal? Amount refunded to user wallet.")) return;
        const list = loadAllWithdrawals();
        const i = list.findIndex((w) => w.id === btn.dataset.id);
        if (i >= 0) {
          const wd = list[i];
          const w = getWallet(wd.userPhone);
          w.winnings = +(w.winnings + wd.amount).toFixed(2);
          w.balance = +(w.balance + wd.amount).toFixed(2);
          updateWallet(wd.userPhone, w);
          list[i].status = "rejected";
          saveAllWithdrawals(list);
          refreshWithdrawals();
          refreshUsers();
        }
      };
    });
  }

  /* ========== MATCH STATUS BADGE ========== */
  function statusBadge(status) {
    const s = status || "upcoming";
    const color = s === "live" ? "#e53935" : s === "completed" ? "#6b7280" : "#f5c518";
    const label = s === "live" ? "LIVE" : s === "completed" ? "DONE" : "UPCOMING";
    return `<span class="am-time" style="background:${color}22;color:${color};border:1px solid ${color}55;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700">${label}</span>`;
  }

  function refreshMatches() {
    const list = getMatches();
    matchListEl.innerHTML = list.length
      ? list.map((m) => `
        <div class="admin-match-row" data-id="${m.id}">
          <div class="am-main">
            <b>${m.teamA?.code || "?"} vs ${m.teamB?.code || "?"}</b>
            <small>${m.series || ""}</small>
          </div>
          <div class="am-meta">
            ${statusBadge(m.status)}
            <span class="am-prize">${m.startTime || ""}</span>
          </div>
          <div class="am-actions">
            <button type="button" class="am-edit" data-id="${m.id}">Edit</button>
            <button type="button" class="am-del" data-id="${m.id}">${icon("trash")}</button>
          </div>
        </div>`).join("")
      : `<p class="empty-matches">No matches. Click Add Match.</p>`;

    matchListEl.querySelectorAll(".am-del").forEach((btn) => {
      btn.onclick = () => {
        if (confirm("Delete this match? Entry fees will be refunded to all users.")) {
          deleteMatch(btn.dataset.id);
          refreshAll();
        }
      };
    });
    matchListEl.querySelectorAll(".am-edit").forEach((btn) => {
      btn.onclick = () => openMatchForm(getMatches().find((m) => m.id === btn.dataset.id));
    });

    const opts = `<option value="">Select match…</option>` +
      list.map((m) => `<option value="${m.id}">${m.teamA?.code} vs ${m.teamB?.code} — ${m.series || ""}</option>`).join("");
    playerSelect.innerHTML = opts;
    pointsSelect.innerHTML = opts;
  }

  function refreshContests() {
    const list = getContests();
    const matches = getMatches();
    contestListEl.innerHTML = list.length
      ? list.map((c) => {
          const m = matches.find((x) => x.id === c.matchId);
          return `
          <div class="admin-match-row">
            <div class="am-main">
              <b>${c.name}</b>
              <small>${m ? m.teamA?.code + " vs " + m.teamB?.code : c.matchId} · ₹${c.entryFee} · ${c.filled}/${c.spots}</small>
            </div>
            <div class="am-meta"><span class="am-prize">₹${(c.prizePool || 0).toLocaleString("en-IN")}</span></div>
            <div class="am-actions">
              <button type="button" class="am-edit c-edit" data-id="${c.id}">Edit</button>
              <button type="button" class="am-del c-del" data-id="${c.id}">${icon("trash")}</button>
            </div>
          </div>`;
        }).join("")
      : `<p class="empty-matches">No contests yet.</p>`;

    contestListEl.querySelectorAll(".c-del").forEach((btn) => {
      btn.onclick = () => {
        if (confirm("Delete contest?")) {
          deleteContest(btn.dataset.id);
          refreshContests();
        }
      };
    });
    contestListEl.querySelectorAll(".c-edit").forEach((btn) => {
      btn.onclick = () => {
        const c = getContests().find((x) => x.id === btn.dataset.id);
        if (c) openContestForm(c);
      };
    });
  }

  /* ========== MATCH FORM ========== */
  function openMatchForm(existing = null) {
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto";
    const modal = document.createElement("div");
    modal.style.cssText = "background:#1a1530;border:1px solid #3a2f5c;border-radius:16px;padding:20px;width:100%;max-width:480px;max-height:90vh;overflow:auto";
    const dtVal = existing?.startAt ? new Date(existing.startAt).toISOString().slice(0, 16) : "";

    modal.innerHTML = `
      <h3 style="margin:0 0 16px;color:#f5c518">${existing ? "Edit Match" : "Add Match"}</h3>
      <label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Series</label>
      <input id="mf-series" type="text" value="${existing?.series || ""}" placeholder="e.g. Sri Lanka tour of India 2026 • 1st T20I" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;margin-bottom:12px"/>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
        <div><label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Team A code</label><input id="mf-ta-code" type="text" value="${existing?.teamA?.code || "IND"}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff"/></div>
        <div><label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Team A name</label><input id="mf-ta-name" type="text" value="${existing?.teamA?.name || "India"}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff"/></div>
        <div><label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Team A flag</label><input id="mf-ta-flag" type="text" value="${existing?.teamA?.flag || "🇮🇳"}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff"/></div>
        <div><label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Team B code</label><input id="mf-tb-code" type="text" value="${existing?.teamB?.code || "SL"}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff"/></div>
        <div><label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Team B name</label><input id="mf-tb-name" type="text" value="${existing?.teamB?.name || "Sri Lanka"}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff"/></div>
        <div><label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Team B flag</label><input id="mf-tb-flag" type="text" value="${existing?.teamB?.flag || "🇱🇰"}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff"/></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
        <div><label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Start time (display)</label><input id="mf-time" type="text" value="${existing?.startTime || "07:00 PM"}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff"/></div>
        <div><label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Start date & time</label><input id="mf-startat" type="datetime-local" value="${dtVal}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff"/></div>
      </div>
      <div style="margin-bottom:12px">
        <label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Venue</label>
        <input id="mf-venue" type="text" value="${existing?.venue || ""}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff"/>
      </div>
      <label style="display:block;font-size:12px;color:#aaa;margin-bottom:6px">Match Status</label>
      <div style="display:flex;gap:8px;margin-bottom:16px">
        <button type="button" class="mf-status" data-status="upcoming" style="flex:1;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;cursor:pointer;font-weight:700">UPCOMING</button>
        <button type="button" class="mf-status" data-status="live" style="flex:1;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;cursor:pointer;font-weight:700">LIVE</button>
        <button type="button" class="mf-status" data-status="completed" style="flex:1;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;cursor:pointer;font-weight:700">COMPLETED</button>
      </div>
      <div style="display:flex;gap:10px">
        <button type="button" id="mf-save" style="flex:1;padding:12px;border-radius:8px;border:none;background:#f5c518;color:#000;font-weight:700;cursor:pointer">Save Match</button>
        <button type="button" id="mf-cancel" style="padding:12px 16px;border-radius:8px;border:1px solid #555;background:transparent;color:#ccc;cursor:pointer">Cancel</button>
      </div>`;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    let selectedStatus = existing?.status || "upcoming";
    function paintStatusButtons() {
      modal.querySelectorAll(".mf-status").forEach((b) => {
        const s = b.dataset.status;
        const active = s === selectedStatus;
        const color = s === "live" ? "#e53935" : s === "completed" ? "#6b7280" : "#f5c518";
        b.style.background = active ? color : "#0d0a18";
        b.style.color = "#fff";
        b.style.borderColor = active ? color : "#444";
      });
    }
    paintStatusButtons();
    modal.querySelectorAll(".mf-status").forEach((btn) => {
      btn.onclick = () => { selectedStatus = btn.dataset.status; paintStatusButtons(); };
    });
    modal.querySelector("#mf-cancel").onclick = () => overlay.remove();
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
    modal.querySelector("#mf-save").onclick = () => {
      const series = modal.querySelector("#mf-series").value.trim();
      if (!series) return alert("Series name required");
      const startAtVal = modal.querySelector("#mf-startat").value;
      const startAt = startAtVal ? new Date(startAtVal).getTime() : Date.now() + 24 * 3600000;
      saveMatch({
        id: existing?.id, series,
        teamA: { code: modal.querySelector("#mf-ta-code").value.trim() || "IND", name: modal.querySelector("#mf-ta-name").value.trim() || "India", flag: modal.querySelector("#mf-ta-flag").value.trim() || "🏏" },
        teamB: { code: modal.querySelector("#mf-tb-code").value.trim() || "SL", name: modal.querySelector("#mf-tb-name").value.trim() || "Sri Lanka", flag: modal.querySelector("#mf-tb-flag").value.trim() || "🏏" },
        startTime: modal.querySelector("#mf-time").value.trim() || "07:00 PM",
        startAt,
        status: selectedStatus,
        venue: modal.querySelector("#mf-venue").value.trim() || ""
      });
      overlay.remove();
      refreshAll();
    };
  }

  function openContestForm(existing = null) {
    const matches = getMatches();
    if (!matches.length) return alert("Pehle match add karo");
    let matchId = existing?.matchId;
    if (!matchId) {
      const matchOpts = matches.map((m, i) => `${i + 1}. ${m.teamA?.code} vs ${m.teamB?.code}`).join("\n");
      const idx = parseInt(prompt(`Match number:\n${matchOpts}`, "1"), 10) - 1;
      if (isNaN(idx) || !matches[idx]) return;
      matchId = matches[idx].id;
    }
    const name = prompt("Contest name", existing?.name || "Mega Contest");
    if (!name) return;
    const entryFee = parseFloat(prompt("Entry fee (₹)", String(existing?.entryFee ?? 49))) || 49;
    const spots = parseInt(prompt("Total spots", String(existing?.spots ?? 10000)), 10) || 10000;
    const prizePool = parseFloat(prompt("Prize pool (₹)", String(existing?.prizePool ?? 400000))) || 400000;
    const firstPrize = parseFloat(prompt("First prize (₹)", String(existing?.firstPrize ?? 100000))) || 100000;
    const filled = parseInt(prompt("Filled spots", String(existing?.filled ?? 0)), 10) || 0;
    saveContest({ id: existing?.id, matchId, name, entryFee, spots, filled, prizePool, firstPrize, type: spots <= 2 ? "h2h" : spots <= 50 ? "small" : "mega" });
    refreshContests();
  }

  /* ========== PLAYERS — DREAM11 STYLE EASY ADD ========== */
  function renderPlayerEditor(matchId) {
    if (!matchId) { playerEditor.innerHTML = `<p class="admin-hint">Match select karo</p>`; return; }
    const players = getPlayers(matchId);
    const match = getMatches().find((m) => m.id === matchId);
    const teamCodes = [match?.teamA?.code, match?.teamB?.code].filter(Boolean);
    const playingCount = players.filter((p) => p.playing !== false).length;

    playerEditor.innerHTML = `
      <div style="background:#1a1530;border:1px solid #3a2f5c;border-radius:10px;padding:12px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div><b style="color:#f5c518">Playing XI</b><p style="font-size:11px;color:#aaa;margin-top:4px">Green = Playing · Red = Not playing</p></div>
          <div style="text-align:right"><b style="font-size:20px;color:#4caf50">${playingCount}</b><small style="color:#aaa">/${players.length}</small></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button type="button" class="btn-add" id="btn-all-playing" style="flex:1;background:#1e7a3a">All Playing</button>
          <button type="button" class="btn-add" id="btn-none-playing" style="flex:1;background:#7a1f1f">None Playing</button>
        </div>
      </div>

      <div class="player-admin-list">
        ${players.map((p) => {
          const isPlaying = p.playing !== false;
          return `
          <div class="player-admin-row" data-id="${p.id}">
            <span style="display:flex;align-items:center;gap:8px;flex:1;min-width:0">
              <span class="play-dot" data-id="${p.id}" style="width:14px;height:14px;border-radius:50%;background:${isPlaying ? "#4caf50" : "#e53935"};cursor:pointer;flex-shrink:0;border:2px solid ${isPlaying ? "#4caf50" : "#e53935"}"></span>
              <b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.name}</b>
              <small style="color:#aaa;flex-shrink:0">${p.role} · <span style="color:#f5c518">${p.team}</span> · ${p.credits}cr</small>
            </span>
            <button type="button" class="am-del p-del" data-id="${p.id}">${icon("trash")}</button>
          </div>`;
        }).join("") || "<p>No players</p>"}
      </div>
      <button class="btn-add" type="button" id="btn-add-player" style="margin-top:12px;width:100%;justify-content:center">${icon("plus")} Add Player</button>
      <button class="btn-add" type="button" id="btn-seed-xi" style="margin-top:8px;background:#333;width:100%;justify-content:center">Quick seed sample XI</button>`;

    playerEditor.querySelectorAll(".play-dot").forEach((dot) => {
      dot.onclick = () => {
        const id = dot.dataset.id;
        const all = getPlayers();
        const i = all.findIndex((x) => x.id === id);
        if (i < 0) return;
        all[i].playing = all[i].playing === false ? true : false;
        savePlayer(all[i]);
        renderPlayerEditor(matchId);
      };
    });
    playerEditor.querySelector("#btn-all-playing")?.addEventListener("click", () => {
      getPlayers(matchId).forEach((p) => { p.playing = true; savePlayer(p); });
      renderPlayerEditor(matchId);
    });
    playerEditor.querySelector("#btn-none-playing")?.addEventListener("click", () => {
      getPlayers(matchId).forEach((p) => { p.playing = false; savePlayer(p); });
      renderPlayerEditor(matchId);
    });
    playerEditor.querySelectorAll(".p-del").forEach((btn) => {
      btn.onclick = () => {
        if (confirm("Delete player?")) { deletePlayer(btn.dataset.id); renderPlayerEditor(matchId); }
      };
    });

    playerEditor.querySelector("#btn-add-player")?.addEventListener("click", () => {
      const overlay = document.createElement("div");
      overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px";
      const modal = document.createElement("div");
      modal.style.cssText = "background:#1a1530;border:1px solid #3a2f5c;border-radius:16px;padding:20px;width:100%;max-width:400px";
      modal.innerHTML = `
        <h3 style="margin:0 0 16px;color:#f5c518">Add Player</h3>
        <label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Player Name</label>
        <input id="ap-name" type="text" placeholder="e.g. Rohit Sharma" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;margin-bottom:12px"/>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
          <div>
            <label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Role</label>
            <select id="ap-role" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff">
              <option value="BAT">BAT</option><option value="WK">WK</option><option value="AR">AR</option><option value="BOWL">BOWL</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Team</label>
            <select id="ap-team" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff">
              ${teamCodes.map((c) => `<option value="${c}">${c}</option>`).join("")}
            </select>
          </div>
        </div>
        <label style="display:block;font-size:12px;color:#aaa;margin-bottom:4px">Credits (max 10)</label>
        <input id="ap-credits" type="number" value="8.5" step="0.5" min="1" max="10" style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0d0a18;color:#fff;margin-bottom:16px"/>
        <div style="display:flex;gap:10px">
          <button type="button" id="ap-save" style="flex:1;padding:12px;border-radius:8px;border:none;background:#f5c518;color:#000;font-weight:700;cursor:pointer">Add Player</button>
          <button type="button" id="ap-cancel" style="padding:12px 16px;border-radius:8px;border:1px solid #555;background:transparent;color:#ccc;cursor:pointer">Cancel</button>
        </div>`;
      overlay.appendChild(modal);
      document.body.appendChild(overlay);
      modal.querySelector("#ap-cancel").onclick = () => overlay.remove();
      overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
      modal.querySelector("#ap-save").onclick = () => {
        const name = modal.querySelector("#ap-name").value.trim();
        if (!name) return alert("Name required");
        savePlayer({
          name,
          role: modal.querySelector("#ap-role").value,
          team: modal.querySelector("#ap-team").value,
          credits: parseFloat(modal.querySelector("#ap-credits").value) || 8.5,
          matchId, points: 0, stats: {}, playing: true
        });
        overlay.remove();
        renderPlayerEditor(matchId);
      };
    });

    playerEditor.querySelector("#btn-seed-xi")?.addEventListener("click", () => {
      if (!confirm("Sample 22 players add karein?")) return;
      const sample = [
        { name: "Rohit Sharma", role: "BAT", credits: 10, team: match.teamA.code },
        { name: "Virat Kohli", role: "BAT", credits: 10, team: match.teamA.code },
        { name: "Suryakumar Yadav", role: "BAT", credits: 9.5, team: match.teamA.code },
        { name: "Hardik Pandya", role: "AR", credits: 9, team: match.teamA.code },
        { name: "Rishabh Pant", role: "WK", credits: 9, team: match.teamA.code },
        { name: "Axar Patel", role: "AR", credits: 8.5, team: match.teamA.code },
        { name: "Jasprit Bumrah", role: "BOWL", credits: 9, team: match.teamA.code },
        { name: "Arshdeep Singh", role: "BOWL", credits: 8.5, team: match.teamA.code },
        { name: "Kuldeep Yadav", role: "BOWL", credits: 8.5, team: match.teamA.code },
        { name: "Mohammed Siraj", role: "BOWL", credits: 8, team: match.teamA.code },
        { name: "Yashasvi Jaiswal", role: "BAT", credits: 9, team: match.teamA.code },
        { name: "Player A", role: "BAT", credits: 8, team: match.teamB.code },
        { name: "Player B", role: "BAT", credits: 8.5, team: match.teamB.code },
        { name: "Player C", role: "WK", credits: 8.5, team: match.teamB.code },
        { name: "Player D", role: "AR", credits: 9, team: match.teamB.code },
        { name: "Player E", role: "AR", credits: 8, team: match.teamB.code },
        { name: "Player F", role: "BOWL", credits: 8.5, team: match.teamB.code },
        { name: "Player G", role: "BOWL", credits: 8, team: match.teamB.code },
        { name: "Player H", role: "BOWL", credits: 8, team: match.teamB.code },
        { name: "Player I", role: "BAT", credits: 8, team: match.teamB.code },
        { name: "Player J", role: "AR", credits: 8.5, team: match.teamB.code },
        { name: "Player K", role: "BAT", credits: 8, team: match.teamB.code }
      ];
      savePlayersBulk(matchId, sample.map((p) => ({ ...p, matchId, points: 0, stats: {}, playing: true })));
      renderPlayerEditor(matchId);
    });
  }

  /* ========== LIVE POINTS — DREAM11 STYLE + RECALC ========== */
  function renderPointsEditor(matchId) {
    if (!matchId) { pointsEditor.innerHTML = `<p class="admin-hint">Match select karo</p>`; return; }
    const players = getPlayers(matchId);
    const match = getMatches().find((m) => m.id === matchId);
    if (!players.length) { pointsEditor.innerHTML = `<p class="admin-hint">Is match mein koi player nahi. Pehle Players tab se add karo.</p>`; return; }

    const teamA = match?.teamA?.code;
    const teamB = match?.teamB?.code;
    const battingTeam = currentInnings === 1 ? teamA : teamB;
    const bowlingTeam = currentInnings === 1 ? teamB : teamA;
    innInfo.textContent = `Innings ${currentInnings}: ${battingTeam} batting · ${bowlingTeam} bowling`;

    const batsmen = players.filter((p) => (p.team === battingTeam) && (p.role === "BAT" || p.role === "WK" || p.role === "AR") && p.playing !== false);
    const bowlers = players.filter((p) => (p.team === bowlingTeam) && (p.role === "BOWL" || p.role === "AR") && p.playing !== false);

    pointsEditor.innerHTML = `
      <div class="score-grid">
        <div class="score-card">
          <h4 class="score-title">🏏 Batting — ${battingTeam}</h4>
          <div class="score-table-wrap"><table class="score-table"><thead><tr><th>Player</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>Pts</th></tr></thead><tbody>
            ${batsmen.map((p) => { const s = p.stats || {}; return `
              <tr data-id="${p.id}" class="bat-row">
                <td class="st-name">${p.name}<small>${p.role} · ${p.team}</small></td>
                <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="runs" data-d="-1">−</button><input type="number" class="st-bat" data-id="${p.id}" data-k="runs" value="${s.runs || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="runs" data-d="1">+</button></div></td>
                <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="ballsFaced" data-d="-1">−</button><input type="number" class="st-bat" data-id="${p.id}" data-k="ballsFaced" value="${s.ballsFaced || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="ballsFaced" data-d="1">+</button></div></td>
                <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="fours" data-d="-1">−</button><input type="number" class="st-bat" data-id="${p.id}" data-k="fours" value="${s.fours || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="fours" data-d="1">+</button></div></td>
                <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="sixes" data-d="-1">−</button><input type="number" class="st-bat" data-id="${p.id}" data-k="sixes" value="${s.sixes || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="sixes" data-d="1">+</button></div></td>
                <td class="st-pts" data-id="${p.id}">${p.points || 0}</td>
              </tr>`; }).join("") || `<tr><td colspan="6">No batsmen</td></tr>`}
          </tbody></table></div>
        </div>
        <div class="score-card">
          <h4 class="score-title">🎯 Bowling — ${bowlingTeam}</h4>
          <div class="score-table-wrap"><table class="score-table"><thead><tr><th>Player</th><th>O</th><th>R</th><th>W</th><th>M</th><th>Pts</th></tr></thead><tbody>
            ${bowlers.map((p) => { const s = p.stats || {}; return `
              <tr data-id="${p.id}" class="bowl-row">
                <td class="st-name">${p.name}<small>${p.role} · ${p.team}</small></td>
                <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="overs" data-d="-0.1">−</button><input type="number" class="st-bowl" data-id="${p.id}" data-k="overs" value="${s.overs || 0}" min="0" step="0.1"/><button class="qty-btn" data-id="${p.id}" data-k="overs" data-d="0.1">+</button></div></td>
                <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="runsConceded" data-d="-1">−</button><input type="number" class="st-bowl" data-id="${p.id}" data-k="runsConceded" value="${s.runsConceded || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="runsConceded" data-d="1">+</button></div></td>
                <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="wickets" data-d="-1">−</button><input type="number" class="st-bowl" data-id="${p.id}" data-k="wickets" value="${s.wickets || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="wickets" data-d="1">+</button></div></td>
                <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="maidens" data-d="-1">−</button><input type="number" class="st-bowl" data-id="${p.id}" data-k="maidens" value="${s.maidens || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="maidens" data-d="1">+</button></div></td>
                <td class="st-pts" data-id="${p.id}">${p.points || 0}</td>
              </tr>`; }).join("") || `<tr><td colspan="6">No bowlers</td></tr>`}
          </tbody></table></div>
        </div>
      </div>
      <div class="score-card" style="margin-top:14px">
        <h4 class="score-title">🧤 Fielding</h4>
        <div class="score-table-wrap"><table class="score-table"><thead><tr><th>Player</th><th>Catch</th><th>Stumping</th><th>Run Out</th><th>Pts</th></tr></thead><tbody>
          ${players.filter((p) => p.playing !== false).map((p) => { const s = p.stats || {}; return `
            <tr data-id="${p.id}" class="field-row">
              <td class="st-name">${p.name}<small>${p.role} · ${p.team}</small></td>
              <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="catches" data-d="-1">−</button><input type="number" class="st-field" data-id="${p.id}" data-k="catches" value="${s.catches || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="catches" data-d="1">+</button></div></td>
              <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="stumpings" data-d="-1">−</button><input type="number" class="st-field" data-id="${p.id}" data-k="stumpings" value="${s.stumpings || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="stumpings" data-d="1">+</button></div></td>
              <td><div class="qty"><button class="qty-btn" data-id="${p.id}" data-k="runouts" data-d="-1">−</button><input type="number" class="st-field" data-id="${p.id}" data-k="runouts" value="${s.runouts || 0}" min="0"/><button class="qty-btn" data-id="${p.id}" data-k="runouts" data-d="1">+</button></div></td>
              <td class="st-pts" data-id="${p.id}">${p.points || 0}</td>
            </tr>`; }).join("")}
        </tbody></table></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:14px"><button type="button" class="btn-add" id="btn-save-all-points" style="flex:1">💾 Save All Points</button></div>
      <p class="admin-hint" style="margin-top:10px;font-size:12px">Scoring: Run=1 · Four=+1 · Six=+2 · Wicket=25 · Catch=8 · Stumping=12 · RunOut=6 · Maiden=12 · Duck=-2</p>`;

    function calcPreview(playerId) {
      const all = getPlayers();
      const p = all.find((x) => x.id === playerId);
      if (!p) return 0;
      const s = p.stats || {};
      let pts = 0;
      pts += (s.runs || 0) * POINT_RULES.run;
      pts += (s.fours || 0) * POINT_RULES.four;
      pts += (s.sixes || 0) * POINT_RULES.six;
      pts += (s.wickets || 0) * POINT_RULES.wicket;
      pts += (s.catches || 0) * POINT_RULES.catch;
      pts += (s.stumpings || 0) * POINT_RULES.stumping;
      pts += (s.runouts || 0) * POINT_RULES.runout;
      pts += (s.maidens || 0) * POINT_RULES.maiden;
      if ((s.runs === 0 || s.runs === undefined) && s.ballsFaced > 0) pts += POINT_RULES.duck;
      if (s.overs >= 2 && s.runsConceded != null) {
        const eco = s.runsConceded / s.overs;
        if (eco < 5) pts += 6; else if (eco < 6) pts += 4; else if (eco >= 9 && eco < 10) pts -= 1; else if (eco >= 10) pts -= 3;
      }
      return +pts.toFixed(1);
    }

    // ✅ Team points recalculate karta hai
    function updateField(id, key, val) {
      const all = getPlayers();
      const i = all.findIndex((x) => x.id === id);
      if (i < 0) return;
      all[i].stats = { ...(all[i].stats || {}), [key]: val };
      all[i].points = calcPreview(id);
      savePlayer(all[i]);
      recalcMatchTeams(matchId);
      const cell = pointsEditor.querySelector(`.st-pts[data-id="${id}"]`);
      if (cell) cell.textContent = all[i].points;
    }

    pointsEditor.querySelectorAll(".st-bat, .st-bowl, .st-field").forEach((inp) => {
      inp.addEventListener("input", () => {
        updateField(inp.dataset.id, inp.dataset.k, +inp.value || 0);
      });
    });

    pointsEditor.querySelectorAll(".qty-btn").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.id;
        const key = btn.dataset.k;
        const d = parseFloat(btn.dataset.d) || 0;
        const inp = pointsEditor.querySelector(`input[data-id="${id}"][data-k="${key}"]`);
        if (!inp) return;
        let val = (+inp.value || 0) + d;
        if (val < 0) val = 0;
        if (key === "overs") val = +val.toFixed(1);
        else val = Math.round(val);
        inp.value = val;
        updateField(id, key, val);
      };
    });

    pointsEditor.querySelector("#btn-save-all-points").onclick = () => {
      pointsEditor.querySelectorAll(".st-bat, .st-bowl, .st-field").forEach((inp) => {
        updateField(inp.dataset.id, inp.dataset.k, +inp.value || 0);
      });
      recalcMatchTeams(matchId);
      alert("✅ Sab players ke points save ho gaye!");
      renderPointsEditor(matchId);
    };
  }

  function refreshAll() {
    refreshMatches();
    refreshContests();
    renderPlayerEditor(playerSelect.value);
    renderPointsEditor(pointsSelect.value);
    refreshUsers();
    refreshWithdrawals();
  }

  container.querySelector("#btn-inn-1")?.addEventListener("click", () => {
    currentInnings = 1;
    container.querySelector("#btn-inn-1").style.background = "#1e7a3a";
    container.querySelector("#btn-inn-2").style.background = "#333";
    renderPointsEditor(pointsSelect.value);
  });
  container.querySelector("#btn-inn-2")?.addEventListener("click", () => {
    currentInnings = 2;
    container.querySelector("#btn-inn-1").style.background = "#333";
    container.querySelector("#btn-inn-2").style.background = "#1e7a3a";
    renderPointsEditor(pointsSelect.value);
  });

  container.querySelectorAll(".admin-tile").forEach((btn) => {
    btn.addEventListener("click", () => {
      container.querySelectorAll(".admin-tile").forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
      container.querySelector("#panel-matches").hidden = btn.dataset.panel !== "matches";
      container.querySelector("#panel-players").hidden = btn.dataset.panel !== "players";
      container.querySelector("#panel-points").hidden = btn.dataset.panel !== "points";
      container.querySelector("#panel-contests").hidden = btn.dataset.panel !== "contests";
      container.querySelector("#panel-users").hidden = btn.dataset.panel !== "users";
      container.querySelector("#panel-withdrawals").hidden = btn.dataset.panel !== "withdrawals";
    });
  });

  container.querySelector("#btn-add-match")?.addEventListener("click", () => openMatchForm());
  container.querySelector("#btn-add-contest")?.addEventListener("click", () => openContestForm());
  playerSelect?.addEventListener("change", () => renderPlayerEditor(playerSelect.value));
  pointsSelect?.addEventListener("change", () => renderPointsEditor(pointsSelect.value));
  container.querySelector("#admin-back")?.addEventListener("click", () => onBack?.());
  container.querySelector("#admin-logout")?.addEventListener("click", () => onLogout?.());

  refreshAll();
}