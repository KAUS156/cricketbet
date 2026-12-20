import { sports, promoCards, matches } from "./data.js";
import { getContestsForMatch, joinContest, hasJoined, formatINR } from "./contests.js";
import { getBalance, addMoney, deduct, requestWithdraw, getTransactions } from "./wallet.js";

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
    back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ""}</svg>`;
};

function matchCard(m) {
  return `
    <article class="match-card" data-id="${m.id}">
      <div class="match-series">
        <span>${m.series}</span>
        <button class="match-more" type="button">⋮</button>
      </div>
      <div class="match-body">
        <div class="team team-a">
          <span class="flag">${m.teamA.flag}</span>
          <div><b>${m.teamA.code}</b><small>${m.teamA.name}</small></div>
        </div>
        <div class="match-meta">
          <span class="timer">${m.timeLeft}</span>
          <span class="start">${m.startTime}</span>
        </div>
        <div class="team team-b">
          <div><b>${m.teamB.code}</b><small>${m.teamB.name}</small></div>
          <span class="flag">${m.teamB.flag}</span>
        </div>
      </div>
      <div class="match-footer">
        <span class="prize">${icon("fire")} ${m.prize}</span>
        ${m.lineups ? `<span class="lineups">⚡ ${m.lineupNote || "Lineups out"}</span>` : ""}
        <button class="join-match-btn" data-id="${m.id}" type="button">Join Contest</button>
      </div>
    </article>`;
}

export function renderUserHome(container, ctx) {
  const { onProfile, onWallet, onMatch } = ctx;
  const bal = getBalance();

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-profile" type="button">${icon("account")}</button>
        <div class="hdr-logo">
          <span class="logo-mark">C11</span>
          <span class="logo-text">CRICKET<span>11</span></span>
        </div>
        <div class="hdr-actions">
          <button class="hdr-wallet" id="btn-wallet" type="button">
            ${icon("wallet")} ₹${bal.toLocaleString("en-IN")}
          </button>
          <button class="hdr-btn" type="button">${icon("bell")}</button>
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
        <div class="section-actions">
          <span class="badge-off">Join & Win</span>
        </div>
      </div>

      <div class="match-list">${matches.map(matchCard).join("")}</div>

      <nav class="bottom-nav">
        <button class="nav-item active" type="button">${icon("home")}<span>Home</span></button>
        <button class="nav-item" id="nav-wallet" type="button">${icon("wallet")}<span>Wallet</span></button>
        <button class="nav-item" type="button">${icon("trophy")}<span>My Matches</span></button>
        <button class="nav-item" id="nav-profile" type="button">${icon("account")}<span>Profile</span></button>
      </nav>
    </div>
  `;

  container.querySelector("#btn-profile")?.addEventListener("click", () => onProfile?.());
  container.querySelector("#nav-profile")?.addEventListener("click", () => onProfile?.());
  container.querySelector("#btn-wallet")?.addEventListener("click", () => onWallet?.());
  container.querySelector("#nav-wallet")?.addEventListener("click", () => onWallet?.());

  container.querySelectorAll(".join-match-btn, .match-card").forEach((el) => {
    el.addEventListener("click", (e) => {
      const id = el.dataset.id || el.closest(".match-card")?.dataset.id;
      if (id) onMatch?.(id);
    });
  });
}

export function renderMatchContests(container, { matchId, user, onBack, onWallet }) {
  const match = matches.find((m) => m.id === matchId);
  if (!match) {
    container.innerHTML = `<div class="app-shell"><p style="padding:20px">Match not found</p></div>`;
    return;
  }
  const phone = user?.phoneNumber || "";
  const contests = getContestsForMatch(matchId);
  const bal = getBalance();

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
        <div class="hdr-logo">
          <span class="logo-text">${match.teamA.code} vs ${match.teamB.code}</span>
        </div>
        <button class="hdr-wallet" id="btn-wallet" type="button">${icon("wallet")} ₹${bal.toLocaleString("en-IN")}</button>
      </header>

      <div class="match-banner">
        <div class="mb-teams">
          <span>${match.teamA.flag} <b>${match.teamA.code}</b></span>
          <span class="mb-vs">VS</span>
          <span><b>${match.teamB.code}</b> ${match.teamB.flag}</span>
        </div>
        <div class="mb-meta">${match.series} · ${match.timeLeft} left · ${match.startTime}</div>
      </div>

      <div class="section-head"><h2>Contests</h2><span class="badge-off">${contests.length} available</span></div>

      <div class="contest-list">
        ${contests.length === 0 ? `<p class="empty-note">No contests yet. Admin can create from Admin Panel.</p>` : ""}
        ${contests.map((c) => {
          const pct = Math.min(100, Math.round((c.filled / c.spots) * 100));
          const joined = hasJoined(phone, c.id);
          const full = c.filled >= c.spots;
          return `
            <article class="contest-card">
              <div class="cc-top">
                <div>
                  <b>${c.name}</b>
                  <small>1st prize ${formatINR(c.firstPrize)}</small>
                </div>
                <div class="cc-prize">${formatINR(c.prize)}</div>
              </div>
              <div class="cc-bar"><i style="width:${pct}%"></i></div>
              <div class="cc-foot">
                <span>${c.filled.toLocaleString()} / ${c.spots.toLocaleString()} spots</span>
                <span>Entry ₹${c.entry}</span>
              </div>
              <button class="cc-join ${joined ? "joined" : ""}" data-id="${c.id}" data-entry="${c.entry}"
                type="button" ${joined || full ? "disabled" : ""}>
                ${joined ? "Joined ✓" : full ? "Full" : `Join ₹${c.entry}`}
              </button>
            </article>`;
        }).join("")}
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());
  container.querySelector("#btn-wallet")?.addEventListener("click", () => onWallet?.());

  container.querySelectorAll(".cc-join:not(:disabled)").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const entry = Number(btn.dataset.entry);
      try {
        if (getBalance() < entry) {
          if (confirm(`Need ₹${entry}. Balance ₹${getBalance()}. Add money to wallet?`)) onWallet?.();
          return;
        }
        if (!confirm(`Join contest for ₹${entry}? Amount will be deducted from wallet.`)) return;
        deduct(entry, `Joined ${id}`);
        joinContest(id, phone);
        alert("Joined successfully! Team selection can be added next.");
        renderMatchContests(container, { matchId, user, onBack, onWallet });
      } catch (err) {
        alert(err.message || "Could not join");
      }
    });
  });
}

export function renderWallet(container, { user, onBack }) {
  const bal = getBalance();
  const txs = getTransactions();

  container.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <button class="hdr-btn" id="btn-back" type="button">${icon("back")}</button>
        <div class="hdr-logo"><span class="logo-text">Wallet</span></div>
        <div class="hdr-actions"></div>
      </header>

      <div class="wallet-body">
        <div class="wallet-card">
          <small>Available Balance</small>
          <div class="w-bal">₹${bal.toLocaleString("en-IN")}</div>
          <div class="w-actions">
            <button class="w-btn primary" id="btn-add" type="button">${icon("plus")} Add Money</button>
            <button class="w-btn" id="btn-wd" type="button">Withdraw</button>
          </div>
        </div>

        <div class="wallet-form" id="add-form" hidden>
          <h3>Add money (UPI demo)</h3>
          <p class="hint">Demo mode: amount is credited instantly. Real UPI ke liye Razorpay/PhonePe connect karo.</p>
          <div class="quick-amt">
            ${[50, 100, 200, 500, 1000].map((a) => `<button type="button" data-amt="${a}">₹${a}</button>`).join("")}
          </div>
          <input id="add-amt" type="number" min="1" placeholder="Enter amount" />
          <input id="add-upi" type="text" placeholder="Your UPI ID (optional)" />
          <button class="btn-primary" id="add-confirm" type="button">Pay via UPI (Demo)</button>
        </div>

        <div class="wallet-form" id="wd-form" hidden>
          <h3>Withdraw</h3>
          <p class="hint">Demo: amount holds as pending. Admin can see requests. Real payout needs payment API.</p>
          <input id="wd-amt" type="number" min="1" placeholder="Amount" />
          <input id="wd-upi" type="text" placeholder="UPI ID e.g. name@okaxis" />
          <button class="btn-primary" id="wd-confirm" type="button">Request Withdraw</button>
        </div>

        <h3 class="tx-title">Recent transactions</h3>
        <div class="tx-list">
          ${txs.length === 0 ? `<p class="empty-note">No transactions yet</p>` : ""}
          ${txs.map((t) => `
            <div class="tx-row">
              <div>
                <b>${t.note}</b>
                <small>${new Date(t.at).toLocaleString("en-IN")}</small>
              </div>
              <span class="${t.type === "debit" || t.type === "withdraw" ? "neg" : "pos"}">
                ${t.type === "debit" || t.type === "withdraw" ? "−" : "+"}₹${t.amount}
              </span>
            </div>
          `).join("")}
        </div>
      </div>
    </div>
  `;

  container.querySelector("#btn-back")?.addEventListener("click", () => onBack?.());

  const addForm = container.querySelector("#add-form");
  const wdForm = container.querySelector("#wd-form");

  container.querySelector("#btn-add")?.addEventListener("click", () => {
    addForm.hidden = !addForm.hidden;
    wdForm.hidden = true;
  });
  container.querySelector("#btn-wd")?.addEventListener("click", () => {
    wdForm.hidden = !wdForm.hidden;
    addForm.hidden = true;
  });

  container.querySelectorAll(".quick-amt button").forEach((b) => {
    b.addEventListener("click", () => {
      container.querySelector("#add-amt").value = b.dataset.amt;
    });
  });

  container.querySelector("#add-confirm")?.addEventListener("click", () => {
    const amt = Number(container.querySelector("#add-amt").value);
    try {
      // Demo UPI: open upi:// intent on mobile if possible, still credit in demo
      const upi = container.querySelector("#add-upi").value.trim();
      if (upi) {
        const intent = `upi://pay?pa=${encodeURIComponent(upi)}&pn=Cricket11&am=${amt}&cu=INR&tn=WalletTopup`;
        // Try open UPI app (works on Android WebView / mobile browser sometimes)
        const a = document.createElement("a");
        a.href = intent;
        a.click();
      }
      addMoney(amt, upi ? `UPI top-up (${upi})` : "UPI top-up (demo)");
      alert(`₹${amt} added to wallet (demo).`);
      renderWallet(container, { user, onBack });
    } catch (e) {
      alert(e.message);
    }
  });

  container.querySelector("#wd-confirm")?.addEventListener("click", () => {
    const amt = Number(container.querySelector("#wd-amt").value);
    const upi = container.querySelector("#wd-upi").value.trim();
    try {
      requestWithdraw(amt, upi);
      alert(`Withdraw ₹${amt} requested to ${upi}. Status: pending.`);
      renderWallet(container, { user, onBack });
    } catch (e) {
      alert(e.message);
    }
  });
}

export function renderUserProfile(container, { user, isAdminUser, onLogout, onAdmin, onBack, onWallet }) {
  const phone = user?.phoneNumber || "—";
  const displayPhone = String(phone).replace("+91", "+91 ");
  const bal = getBalance();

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
        <div class="profile-menu">
          <button class="menu-item" id="btn-wallet" type="button">
            ${icon("wallet")}<span>Wallet · ₹${bal.toLocaleString("en-IN")}</span><span class="chev">→</span>
          </button>
          ${isAdminUser ? `
            <button class="menu-item admin" id="btn-admin" type="button">
              ${icon("admin")}<span>Admin Panel</span><span class="chev">→</span>
            </button>` : ""}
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
