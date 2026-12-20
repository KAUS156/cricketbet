import { matches, ADMIN_PHONES } from "./data.js";
import { getContests, addContest, deleteContest, formatINR } from "./contests.js";
import { getPendingWithdraws } from "./wallet.js";

const icon = (name) => {
  const paths = {
    back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    match: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    money: '<line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ""}</svg>`;
};

export function renderAdmin(container, { user, onBack, onLogout }) {
  const contests = getContests();
  const withdraws = getPendingWithdraws();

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
        <div class="a-stat"><span class="a-num">${matches.length}</span><span class="a-label">Matches</span></div>
        <div class="a-stat"><span class="a-num">${contests.length}</span><span class="a-label">Contests</span></div>
        <div class="a-stat"><span class="a-num">${withdraws.filter(w=>w.status==="pending").length}</span><span class="a-label">Withdraws</span></div>
        <div class="a-stat"><span class="a-num">${ADMIN_PHONES.length}</span><span class="a-label">Admins</span></div>
      </div>

      <div class="admin-grid">
        <button class="admin-tile active" data-panel="contests" type="button">
          ${icon("money")}<b>Contests</b><small>Create entry & prize pools</small>
        </button>
        <button class="admin-tile" data-panel="matches" type="button">
          ${icon("match")}<b>Matches</b><small>Upcoming fixtures</small>
        </button>
        <button class="admin-tile" data-panel="withdraws" type="button">
          ${icon("users")}<b>Withdrawals</b><small>User UPI requests</small>
        </button>
        <button class="admin-tile" data-panel="settings" type="button">
          ${icon("settings")}<b>Admins</b><small>Access list</small>
        </button>
      </div>

      <!-- CONTESTS PANEL -->
      <section class="admin-panel" id="panel-contests">
        <div class="panel-head">
          <h3>All Contests</h3>
          <button class="btn-add" id="btn-show-create" type="button">${icon("plus")} Create Contest</button>
        </div>

        <div class="create-box" id="create-box" hidden>
          <h4>New Contest</h4>
          <label>Match</label>
          <select id="c-match">
            ${matches.map((m) => `<option value="${m.id}">${m.teamA.code} vs ${m.teamB.code} — ${m.series}</option>`).join("")}
          </select>
          <label>Contest name</label>
          <input id="c-name" placeholder="Mega Contest" value="Mega Contest" />
          <div class="form-row">
            <div>
              <label>Entry (₹)</label>
              <input id="c-entry" type="number" value="49" min="1" />
            </div>
            <div>
              <label>Total prize (₹)</label>
              <input id="c-prize" type="number" value="100000" min="1" />
            </div>
          </div>
          <div class="form-row">
            <div>
              <label>Total spots</label>
              <input id="c-spots" type="number" value="1000" min="2" />
            </div>
            <div>
              <label>1st prize (₹)</label>
              <input id="c-first" type="number" value="25000" min="1" />
            </div>
          </div>
          <button class="btn-primary" id="btn-create" type="button">Save Contest</button>
        </div>

        <div class="admin-match-list">
          ${contests.map((c) => {
            const m = matches.find((x) => x.id === c.matchId);
            return `
              <div class="admin-match-row">
                <div class="am-main">
                  <b>${c.name} · ₹${c.entry}</b>
                  <small>${m ? m.teamA.code + " vs " + m.teamB.code : c.matchId} · ${formatINR(c.prize)} · ${c.filled}/${c.spots}</small>
                </div>
                <div class="am-actions">
                  <button type="button" class="am-del" data-id="${c.id}">${icon("trash")}</button>
                </div>
              </div>`;
          }).join("")}
        </div>
      </section>

      <!-- MATCHES PANEL -->
      <section class="admin-panel" id="panel-matches" hidden>
        <div class="panel-head"><h3>Upcoming Matches</h3></div>
        <div class="admin-match-list">
          ${matches.map((m) => `
            <div class="admin-match-row">
              <div class="am-main">
                <b>${m.teamA.code} vs ${m.teamB.code}</b>
                <small>${m.series} · ${m.timeLeft}</small>
              </div>
              <div class="am-meta"><span class="am-prize">${m.prize}</span></div>
            </div>
          `).join("")}
        </div>
        <p class="admin-hint">Matches abhi <code>src/data.js</code> se aate hain. Baad mein sports API (CricAPI / EntitySport) laga sakte ho.</p>
      </section>

      <!-- WITHDRAWS -->
      <section class="admin-panel" id="panel-withdraws" hidden>
        <div class="panel-head"><h3>Withdrawal Requests</h3></div>
        <div class="admin-match-list">
          ${withdraws.length === 0 ? `<p class="admin-hint">No requests yet</p>` : ""}
          ${withdraws.map((w) => `
            <div class="admin-match-row">
              <div class="am-main">
                <b>₹${w.amount} → ${w.upiId}</b>
                <small>${new Date(w.at).toLocaleString("en-IN")} · ${w.status}</small>
              </div>
            </div>
          `).join("")}
        </div>
        <p class="admin-hint">Demo only. Real payout ke liye bank/UPI payout API chahiye.</p>
      </section>

      <!-- SETTINGS -->
      <section class="admin-panel" id="panel-settings" hidden>
        <div class="panel-head"><h3>Admin Phones</h3></div>
        ${ADMIN_PHONES.map((p) => `
          <div class="admin-user-row"><span>🇮🇳 +91 ${p}</span><span class="tag-admin">FULL ACCESS</span></div>
        `).join("")}
        <p class="admin-hint">Edit in <code>src/data.js</code> → <code>ADMIN_PHONES</code></p>
      </section>
    </div>
  `;

  container.querySelector("#admin-back")?.addEventListener("click", () => onBack?.());
  container.querySelector("#admin-logout")?.addEventListener("click", () => onLogout?.());

  const panels = {
    contests: container.querySelector("#panel-contests"),
    matches: container.querySelector("#panel-matches"),
    withdraws: container.querySelector("#panel-withdraws"),
    settings: container.querySelector("#panel-settings")
  };

  container.querySelectorAll(".admin-tile").forEach((btn) => {
    btn.addEventListener("click", () => {
      Object.values(panels).forEach((p) => (p.hidden = true));
      const p = panels[btn.dataset.panel];
      if (p) p.hidden = false;
      container.querySelectorAll(".admin-tile").forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  container.querySelector("#btn-show-create")?.addEventListener("click", () => {
    const box = container.querySelector("#create-box");
    box.hidden = !box.hidden;
  });

  container.querySelector("#btn-create")?.addEventListener("click", () => {
    const matchId = container.querySelector("#c-match").value;
    const name = container.querySelector("#c-name").value.trim() || "Contest";
    const entry = Number(container.querySelector("#c-entry").value);
    const prize = Number(container.querySelector("#c-prize").value);
    const spots = Number(container.querySelector("#c-spots").value);
    const firstPrize = Number(container.querySelector("#c-first").value);
    if (!entry || !prize || !spots) {
      alert("Fill entry, prize and spots");
      return;
    }
    addContest({ matchId, name, entry, prize, spots, firstPrize });
    alert("Contest created! Users can join from match screen.");
    renderAdmin(container, { user, onBack, onLogout });
  });

  container.querySelectorAll(".am-del").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (confirm("Delete contest?")) {
        deleteContest(btn.dataset.id);
        renderAdmin(container, { user, onBack, onLogout });
      }
    });
  });
}
