import "./style.css";

import { auth, firebaseConfigured } from "./firebase.js";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  onAuthStateChanged,
  signOut
  //klgrlkgl
} from "firebase/auth";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import { Capacitor } from "@capacitor/core";
import { isAdmin } from "./data.js";
import { renderUserHome, renderUserProfile, renderMatchContests, renderWallet } from "./userHome.js";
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
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
};

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]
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
          <a class="brand" href="#"><span class="brand-mark">${icon("cricket")}</span>
          <span>CRICKET<span>11</span></span></a>
        </div>
        ${content}
        <footer>© ${new Date().getFullYear()} Cricket 11</footer>
      </div>
    </div>`;
}

function showLogin(message = "", value = phoneNumber) {
  const isError = /invalid|error|fail|wrong|exceed|unauthorized|quota/i.test(message);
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
            <span class="prefix">🇮🇳 +91</span><span class="sep"></span>
            <input id="phone" type="tel" inputmode="numeric" maxlength="10"
              value="${escapeHTML(value)}" placeholder="10-digit number" required />
          </div>
          <div id="recaptcha-container"></div>
          <button class="btn-primary" type="submit" ${busy ? "disabled" : ""}>
            ${busy ? "Sending OTP…" : "Continue"} ${icon("arrow")}
          </button>
        </form>
        <div class="msg ${isError ? "err" : ""}">${escapeHTML(message)}</div>
        <p class="terms">By continuing you agree to our Terms</p>
      </section>
    </div>`);
  document.querySelector("#phone-form").addEventListener("submit", sendOtp);
}

function showOtp(message = "") {
  const isError = /invalid|error|fail|wrong|incorrect/i.test(message);
  shellAuth(`
    <div class="content" style="grid-template-columns:1fr;justify-items:center">
      <section class="auth-card centered">
        <button class="back" id="back" type="button">← Change number</button>
        <div class="otp-icon">${icon("shield")}</div>
        <h2>Enter Code</h2>
        <p class="card-sub">Code sent to <strong>+91 ${escapeHTML(phoneNumber)}</strong></p>
        <form id="otp-form">
          <input class="otp-input" id="otp" type="text" inputmode="numeric" maxlength="6" placeholder="••••••" required />
          <button class="btn-primary" type="submit" ${busy ? "disabled" : ""}>
            ${busy ? "Verifying…" : "Verify & Sign In"} ${icon("arrow")}
          </button>
        </form>
        <div class="msg ${isError ? "err" : ""}">${escapeHTML(message)}</div>
        <div class="resend">
          <button id="resend" type="button" ${secondsLeft > 0 || busy ? "disabled" : ""}>
            ${secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend OTP"}
          </button>
        </div>
      </section>
    </div>`);
  document.querySelector("#back").onclick = () => { stopTimer(); confirmationResult = null; showLogin(); };
  document.querySelector("#otp-form").onsubmit = verifyOtp;
  document.querySelector("#resend").onclick = sendOtp;
  const otp = document.querySelector("#otp");
  otp?.focus();
  otp?.addEventListener("input", () => { otp.value = otp.value.replace(/\D/g, "").slice(0, 6); });
}

function showMessage(m) {
  const n = document.querySelector(".msg");
  if (n) { n.textContent = m; n.classList.toggle("err", /invalid|error|fail|wrong/i.test(m)); }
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

function friendlyError(error) {
  const c = `${error?.code || ""} ${error?.message || ""}`;
  if (/invalid-phone/i.test(c)) return "Invalid mobile number.";
  if (/too-many/i.test(c)) return "Too many attempts.";
  if (/invalid-verification/i.test(c)) return "Incorrect OTP.";
  if (/recaptcha|captcha/i.test(c)) return "Security check failed.";
  if (/unauthorized-domain/i.test(c)) return "Domain not authorized in Firebase.";
  return error?.message || "Something went wrong.";
}

async function sendOtp(e) {
  e?.preventDefault();
  if (busy) return;
  if (!firebaseConfigured) return showMessage("Firebase not configured.");
  const input = document.querySelector("#phone");
  if (input) phoneNumber = input.value.replace(/\D/g, "").slice(-10);
  if (!/^[6-9]\d{9}$/.test(phoneNumber)) return showMessage("Enter valid 10-digit number.");
  busy = true;
  showLogin("Sending OTP…", phoneNumber);
  try {
    if (isNative) {
      const r = await FirebaseAuthentication.signInWithPhoneNumber({ phoneNumber: `+91${phoneNumber}` });
      verificationId = r.verificationId;
    } else {
      if (recaptchaVerifier) { recaptchaVerifier.clear(); recaptchaVerifier = null; }
      recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", { size: "normal" });
      confirmationResult = await signInWithPhoneNumber(auth, `+91${phoneNumber}`, recaptchaVerifier);
    }
    busy = false;
    showOtp("OTP sent.");
    startTimer();
  } catch (err) {
    busy = false;
    if (recaptchaVerifier) { recaptchaVerifier.clear(); recaptchaVerifier = null; }
    showLogin(friendlyError(err), phoneNumber);
  }
}

async function verifyOtp(e) {
  e.preventDefault();
  if (busy) return;
  const code = document.querySelector("#otp").value.trim();
  if (!/^\d{6}$/.test(code)) return showMessage("Enter 6-digit OTP.");
  busy = true;
  showOtp("Verifying…");
  try {
    if (isNative) {
      await FirebaseAuthentication.confirmVerificationCode({ verificationId, verificationCode: code });
    } else {
      if (!confirmationResult) throw new Error("Request OTP again.");
      await confirmationResult.confirm(code);
    }
    busy = false;
  } catch (err) {
    busy = false;
    showOtp(friendlyError(err));
  }
}

async function doLogout() {
  try {
    if (isNative) await FirebaseAuthentication.signOut();
    else await signOut(auth);
  } catch (_) {}
  currentUser = null;
  showLogin();
}

function mount(renderFn, props) {
  app.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "app-root";
  app.appendChild(wrap);
  renderFn(wrap, props);
}

function goHome() {
  if (!currentUser) return showLogin();
  mount(renderUserHome, {
    user: currentUser,
    onProfile: goProfile,
    onWallet: goWallet,
    onMatch: goMatch
  });
}

function goProfile() {
  if (!currentUser) return showLogin();
  mount(renderUserProfile, {
    user: currentUser,
    isAdminUser: isAdmin(currentUser.phoneNumber || phoneNumber),
    onLogout: doLogout,
    onAdmin: goAdmin,
    onBack: goHome,
    onWallet: goWallet
  });
}

function goWallet() {
  if (!currentUser) return showLogin();
  mount(renderWallet, { user: currentUser, onBack: goHome });
}

function goMatch(matchId) {
  if (!currentUser) return showLogin();
  mount(renderMatchContests, {
    matchId,
    user: currentUser,
    onBack: goHome,
    onWallet: goWallet
  });
}

function goAdmin() {
  if (!currentUser) return showLogin();
  if (!isAdmin(currentUser.phoneNumber || phoneNumber)) {
    alert("Admin only. Add number in src/data.js → ADMIN_PHONES");
    return goProfile();
  }
  mount(renderAdmin, { user: currentUser, onBack: goHome, onLogout: doLogout });
}

function onLoggedIn(user) {
  stopTimer();
  currentUser = user;
  if (!user.phoneNumber && phoneNumber) {
    currentUser = { ...user, phoneNumber: `+91${phoneNumber}` };
  }
  goHome();
}

if (isNative) {
  FirebaseAuthentication.addListener("authStateChange", (e) => {
    e.user ? onLoggedIn(e.user) : (currentUser = null, showLogin());
  });
  FirebaseAuthentication.getCurrentUser()
    .then(({ user }) => (user ? onLoggedIn(user) : showLogin()))
    .catch(() => showLogin());
} else {
  onAuthStateChanged(auth, (user) => {
    user ? onLoggedIn(user) : (currentUser = null, showLogin());
  });
}
