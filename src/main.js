import "./style.css";
import { auth, firebaseConfigured } from "./firebase.js";

import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  onAuthStateChanged,
  signOut
} from "firebase/auth";

import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import { Capacitor } from "@capacitor/core";
import { isAdmin } from "./data.js";
import {
  renderUserHome, renderUserProfile, renderContests,
  renderTeamBuilder, renderMyMatches, renderLive, renderMyTeam,
  renderWallet, renderWithdraw, renderAddMoney, renderEditTeam
} from "./userHome.js";
import { renderAdmin } from "./admin.js";

const app = document.querySelector("#app");
const isNative = Capacitor.isNativePlatform();

let phoneNumber = "";
let verificationId = "";
let confirmationResult = null;
let recaptchaVerifier = null;
let resendTimer = null;
let secondsLeft = 0;
let busy = false;
let currentUser = null;

const icon = (name) => {
  const paths = {
    cricket: '<path d="M4 20 20 4"/><path d="m14 4 6 6"/><path d="m4 14 6 6"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
};

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]
  );
}

function sceneHTML() {
  return `
    <div class="planet planet-big"></div>
    <div class="planet planet-mid"></div>
    <div class="planet planet-small"></div>
    <div class="planet planet-tiny"></div>
    <div class="shoot"></div>
    <div class="nebula nebula-1"></div>
    <div class="nebula nebula-2"></div>`;
}

function shellAuth(content) {
  app.innerHTML = `
    <div class="scene">
      ${sceneHTML()}
      <div class="overlay">
        <div class="brand-bar">
          <a class="brand" href="#" aria-label="Cricket 11">
            <span class="brand-mark">${icon("cricket")}</span>
            <span>CRICKET<span>11</span></span>
          </a>
        </div>
        ${content}
        <footer>© ${new Date().getFullYear()} Cricket 11 <span>•</span> Made for cricket fans</footer>
      </div>
    </div>`;
}

/* ========== AUTH ========== */
function showLogin(message = "", value = phoneNumber) {
  const isError = /invalid|error|fail|wrong|exceed|not |unauthorized|quota/i.test(message);

  shellAuth(`
    <div class="content">
      <div class="adventure">
        <h1>SIGN IN TO YOUR<br/><span class="accent">ADVENTURE!</span></h1>
      </div>
      <section class="auth-card">
        <h2>SIGN IN</h2>
        <p class="card-sub">Sign in with mobile number</p>
        <form id="phone-form">
          <label class="field-label" for="phone">Mobile number</label>
          <div class="input-wrap">
            <span class="prefix">🇮🇳 +91</span>
            <span class="sep"></span>
            <input id="phone" type="tel" inputmode="numeric" autocomplete="tel-national"
              maxlength="10" value="${escapeHTML(value)}" placeholder="10-digit number" required />
          </div>
          <div id="recaptcha-container"></div>
          <button class="btn-primary" type="submit" ${busy ? "disabled" : ""}>
            ${busy ? "Sending OTP…" : "Continue"} ${icon("arrow")}
          </button>
        </form>
        <div class="msg ${isError ? "err" : ""}" role="status">${escapeHTML(message)}</div>
        <div class="divider">Or continue with</div>
        <div class="socials">
          <button type="button" class="social" id="google-btn">Google</button>
          <button type="button" class="social" id="fb-btn">Facebook</button>
        </div>
        <p class="terms">By registering you agree to our <a href="#" data-static="terms">Terms and Conditions</a></p>
      </section>
    </div>`);

  document.querySelector("#phone-form").addEventListener("submit", sendOtp);
  document.querySelector("#google-btn")?.addEventListener("click", () =>
    showMessage("Google sign-in coming soon. Use phone OTP.")
  );
  document.querySelector("#fb-btn")?.addEventListener("click", () =>
    showMessage("Facebook sign-in coming soon. Use phone OTP.")
  );
}

function showOtp(message = "") {
  const isError = /invalid|error|fail|wrong|incorrect|expired/i.test(message);
  shellAuth(`
    <div class="content" style="grid-template-columns:1fr;justify-items:center">
      <section class="auth-card centered">
        <button class="back" id="back" type="button">← Change number</button>
        <div class="otp-icon">${icon("shield")}</div>
        <h2>Enter Code</h2>
        <p class="card-sub">6-digit code sent to<br/><strong>+91 ${escapeHTML(phoneNumber)}</strong></p>
        <form id="otp-form">
          <input class="otp-input" id="otp" type="text" inputmode="numeric"
            autocomplete="one-time-code" maxlength="6" placeholder="••••••" required />
          <button class="btn-primary" type="submit" ${busy ? "disabled" : ""}>
            ${busy ? "Verifying…" : "Verify & Sign In"} ${icon("arrow")}
          </button>
        </form>
        <div class="msg ${isError ? "err" : ""}" role="status">${escapeHTML(message)}</div>
        <div class="resend">
          Didn't receive a code?
          <button id="resend" type="button" ${secondsLeft > 0 || busy ? "disabled" : ""}>
            ${secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend OTP"}
          </button>
        </div>
      </section>
    </div>`);

  document.querySelector("#back").addEventListener("click", () => {
    stopTimer();
    confirmationResult = null;
    showLogin();
  });
  document.querySelector("#otp-form").addEventListener("submit", verifyOtp);
  document.querySelector("#resend").addEventListener("click", sendOtp);
  const otpInput = document.querySelector("#otp");
  if (otpInput) {
    otpInput.focus();
    otpInput.addEventListener("input", () => {
      otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 6);
    });
  }
}

function showMessage(message) {
  const node = document.querySelector(".msg");
  if (node) {
    node.textContent = message;
    node.classList.toggle("err", /invalid|error|fail|wrong|incorrect|exceed|not |unauthorized|quota/i.test(message));
  }
}

function startTimer() {
  stopTimer();
  secondsLeft = 30;
  resendTimer = setInterval(() => {
    secondsLeft -= 1;
    const btn = document.querySelector("#resend");
    if (btn) {
      btn.disabled = secondsLeft > 0 || busy;
      btn.textContent = secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend OTP";
    }
    if (secondsLeft <= 0) stopTimer(false);
  }, 1000);
}

function stopTimer(clear = true) {
  if (resendTimer) clearInterval(resendTimer);
  resendTimer = null;
  if (clear) secondsLeft = 0;
}

async function sendOtp(event) {
  event?.preventDefault();
  if (busy) return;
  if (!firebaseConfigured) {
    showMessage("Firebase configuration is missing.");
    return;
  }
  const input = document.querySelector("#phone");
  if (input) phoneNumber = input.value.replace(/\D/g, "").slice(-10);
  if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
    showMessage("Enter a valid 10-digit Indian mobile number.");
    return;
  }
  busy = true;
  showLogin("Preparing phone verification…", phoneNumber);
  try {
    if (isNative) {
      const result = await FirebaseAuthentication.signInWithPhoneNumber({
        phoneNumber: `+91${phoneNumber}`
      });
      verificationId = result.verificationId;
    } else {
      if (recaptchaVerifier) {
        recaptchaVerifier.clear();
        recaptchaVerifier = null;
      }
      recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", {
        size: "normal",
        callback: () => {},
        "expired-callback": () => showMessage("Security verification expired.")
      });
      confirmationResult = await signInWithPhoneNumber(auth, `+91${phoneNumber}`, recaptchaVerifier);
    }
    busy = false;
    showOtp("OTP sent successfully. Check your messages.");
    startTimer();
  } catch (error) {
    console.error("SEND OTP:", error);
    busy = false;
    if (recaptchaVerifier) {
      recaptchaVerifier.clear();
      recaptchaVerifier = null;
    }
    showLogin(friendlyError(error), phoneNumber);
  }
}

async function verifyOtp(event) {
  event.preventDefault();
  if (busy) return;
  const code = document.querySelector("#otp").value.trim();
  if (!/^\d{6}$/.test(code)) {
    showMessage("Enter the 6-digit OTP.");
    return;
  }
  busy = true;
  showOtp("Verifying your number…");
  try {
    if (isNative) {
      await FirebaseAuthentication.confirmVerificationCode({ verificationId, verificationCode: code });
    } else {
      if (!confirmationResult) throw new Error("Please request a new OTP.");
      await confirmationResult.confirm(code);
    }
    busy = false;
  } catch (error) {
    console.error("VERIFY OTP:", error);
    busy = false;
    showOtp(friendlyError(error));
  }
}

function friendlyError(error) {
  const combined = `${error?.code || ""} ${error?.message || ""}`;
  if (/invalid-phone-number/i.test(combined)) return "Invalid mobile number.";
  if (/too-many-requests/i.test(combined)) return "Too many attempts. Wait and try again.";
  if (/invalid-verification-code/i.test(combined)) return "Incorrect OTP.";
  if (/captcha|recaptcha/i.test(combined)) return "Security check failed. Refresh.";
  if (/quota-exceeded/i.test(combined)) return "SMS quota exceeded.";
  if (/operation-not-allowed/i.test(combined)) return "Phone auth not enabled in Firebase.";
  if (/unauthorized-domain/i.test(combined)) return "Domain not authorized in Firebase.";
  if (/network-request-failed/i.test(combined)) return "Network error.";
  return error?.message || "Something went wrong.";
}

/* ========== ROUTES ========== */
async function doLogout() {
  try {
    if (isNative) await FirebaseAuthentication.signOut();
    else await signOut(auth);
  } catch (e) { console.error(e); }
  currentUser = null;
  showLogin();
}

function goHome() {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderUserHome(wrap, {
    user: currentUser,
    onLogout: doLogout,
    onAdmin: goAdmin,
    onProfile: goProfile,
    onOpenMatch: goContests,
    onMyMatches: goMyMatches,
    onLive: goLive
  });
}

function goMyMatches() {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderMyMatches(wrap, {
    user: currentUser,
    onBack: goHome,
    onOpenMatch: goContests,
    onOpenTeam: goMyTeam
  });
}

function goMyTeam(matchId, contestId) {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderMyTeam(wrap, {
    matchId,
    contestId,
    user: currentUser,
    onBack: goMyMatches,
    onEditTeam: goEditTeam
  });
}

function goEditTeam(matchId, contestId) {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderEditTeam(wrap, {
    matchId,
    contestId,
    user: currentUser,
    onBack: () => goMyTeam(matchId, contestId),
    onSaved: () => goMyTeam(matchId, contestId)
  });
}

function goLive() {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderLive(wrap, {
    user: currentUser,
    onBack: goHome,
    onOpenMatch: goContests
  });
}

function goContests(matchId) {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderContests(wrap, {
    matchId,
    user: currentUser,
    onBack: goHome,
    onJoinContest: (contestId, mId) => goTeamBuilder(mId, contestId)
  });
}

function goTeamBuilder(matchId, contestId) {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderTeamBuilder(wrap, {
    matchId,
    contestId,
    user: currentUser,
    onBack: () => goContests(matchId),
    onTeamSaved: () => goHome()
  });
}

function goProfile() {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  const adminUser = isAdmin(currentUser.phoneNumber || phoneNumber);
  renderUserProfile(wrap, {
    user: currentUser,
    isAdminUser: adminUser,
    onLogout: doLogout,
    onAdmin: goAdmin,
    onBack: goHome,
    onWallet: goWallet
  });
}

function goWallet() {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderWallet(wrap, {
    user: currentUser,
    onBack: goProfile,
    onAddMoney: goAddMoney,
    onWithdraw: goWithdraw
  });
}

function goWithdraw() {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderWithdraw(wrap, {
    user: currentUser,
    onBack: goWallet
  });
}

function goAddMoney() {
  if (!currentUser) return showLogin();
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderAddMoney(wrap, {
    user: currentUser,
    onBack: goWallet
  });
}

function goAdmin() {
  if (!currentUser) return showLogin();
  if (!isAdmin(currentUser.phoneNumber || phoneNumber)) {
    alert("Admin access only. Add your number in src/data.js → ADMIN_PHONES");
    return goProfile();
  }
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderAdmin(wrap, {
    user: currentUser,
    onBack: goHome,
    onLogout: doLogout
  });
}

function onLoggedIn(user) {
  stopTimer();
  currentUser = user;
  if (!user.phoneNumber && phoneNumber) {
    currentUser = { ...user, phoneNumber: `+91${phoneNumber}` };
  }
  goHome();
}

/* ========== AUTH LISTENERS ========== */
if (isNative) {
  FirebaseAuthentication.addListener("authStateChange", (event) => {
    if (event.user) onLoggedIn(event.user);
    else {
      currentUser = null;
      showLogin();
    }
  });
  FirebaseAuthentication.getCurrentUser()
    .then(({ user }) => (user ? onLoggedIn(user) : showLogin()))
    .catch(() => showLogin());
} else {
  onAuthStateChanged(auth, (user) => {
    if (user) onLoggedIn(user);
    else {
      currentUser = null;
      showLogin();
    }
  });
}

if (!firebaseConfigured) {
  console.warn("Cricket 11: Firebase configuration is missing.");
}