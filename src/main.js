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

const app = document.querySelector("#app");
const isNative = Capacitor.isNativePlatform();

let phoneNumber = "";
let verificationId = "";
let confirmationResult = null;
let recaptchaVerifier = null;
let resendTimer = null;
let secondsLeft = 0;
let busy = false;

const icon = (name) => {
  const paths = {
    cricket: '<path d="M4 20 20 4"/><path d="m14 4 6 6"/><path d="m4 14 6 6"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
};

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function shell(content) {
  app.innerHTML = `
    <main class="page">
      <header class="topbar">
        <a class="brand" href="#" aria-label="Cricket 11 home">
          <span class="brand-mark">${icon("cricket")}</span>
          <span>CRICKET<span class="brand-11">11</span></span>
        </a>
        <span class="top-note"><i></i> CRICKET, CONNECTED</span>
      </header>
      ${content}
      <footer>© ${new Date().getFullYear()} Cricket 11 <span>•</span> Made for cricket fans</footer>
    </main>`;
}

function showLogin(message = "", value = phoneNumber) {
  shell(`
    <section class="auth-layout">
      <div class="intro">
        <div class="eyebrow"><span></span> THE GAME STARTS HERE</div>
        <h1>Every match.<br/><em>One destination.</em></h1>
        <p class="intro-copy">Stay connected to the game you love. Sign in to your Cricket 11 account with your mobile number.</p>
        <div class="feature-row">
          <span class="feature-icon">${icon("shield")}</span>
          <div><b>Secure sign-in</b><small>Verified with Firebase phone authentication</small></div>
        </div>
        <div class="stadium-art" aria-hidden="true">
          <div class="stadium-glow"></div><div class="pitch"></div>
          <div class="stumps"><i></i><i></i><i></i></div>
          <div class="ball"></div>
          <div class="stadium-caption">PASSION. PLAY. CRICKET.</div>
        </div>
      </div>
      <section class="auth-card">
        <div class="card-kicker">WELCOME TO CRICKET 11</div>
        <h2>Sign in</h2>
        <p class="card-sub">Enter your mobile number to receive a one-time password.</p>
        <form id="phone-form">
          <label for="phone">Mobile number</label>
          <div class="phone-field">
            <span class="country">🇮🇳 +91</span><span class="field-divider"></span>
            <input id="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" value="${escapeHTML(value)}" placeholder="Enter 10-digit number" required />
          </div>
          <div id="recaptcha-container"></div>
          <button class="primary-btn" type="submit" ${busy ? "disabled" : ""}>${busy ? "Sending OTP…" : "Continue"} ${icon("arrow")}</button>
        </form>
        <div class="message" role="status">${escapeHTML(message)}</div>
        <div class="secure-note">${icon("shield")} Your number is used only for account verification.</div>
        <p class="terms">By continuing, you agree to our <a href="#" data-static="terms">Terms</a> and <a href="#" data-static="privacy">Privacy Policy</a>.</p>
      </section>
    </section>`);

  document.querySelector("#phone-form").addEventListener("submit", sendOtp);
  document.querySelectorAll("[data-static]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    showMessage("Please add your published " + a.dataset.static + " URL before launch.");
  }));
}

function showOtp(message = "") {
  shell(`
    <section class="auth-layout single">
      <div class="auth-card otp-card">
        <button class="back-btn" id="back">← Change number</button>
        <div class="otp-symbol">${icon("shield")}</div>
        <div class="card-kicker">PHONE VERIFICATION</div>
        <h2>Enter the code</h2>
        <p class="card-sub">We sent a 6-digit verification code to <strong>+91 ${escapeHTML(phoneNumber)}</strong>.</p>
        <form id="otp-form">
          <label for="otp">One-time password</label>
          <input class="otp-input" id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required />
          <button class="primary-btn" type="submit" ${busy ? "disabled" : ""}>${busy ? "Verifying…" : "Verify & sign in"} ${icon("arrow")}</button>
        </form>
        <div class="message" role="status">${escapeHTML(message)}</div>
        <div class="resend-row">Didn't receive a code? <button id="resend" ${secondsLeft > 0 || busy ? "disabled" : ""}>${secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend OTP"}</button></div>
      </div>
    </section>`);

  document.querySelector("#back").addEventListener("click", () => {
    stopTimer();
    confirmationResult = null;
    showLogin();
  });
  document.querySelector("#otp-form").addEventListener("submit", verifyOtp);
  document.querySelector("#resend").addEventListener("click", sendOtp);
}

function showMessage(message) {
  const node = document.querySelector(".message");
  if (node) node.textContent = message;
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
    showMessage("Firebase configuration is missing. Check src/firebase.js.");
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
        callback: () => console.info("Firebase reCAPTCHA completed"),
        "expired-callback": () => showMessage("Security verification expired. Please try again.")
      });

      confirmationResult = await signInWithPhoneNumber(
        auth,
        `+91${phoneNumber}`,
        recaptchaVerifier
      );
    }

    busy = false;
    showOtp("OTP sent successfully. Check your messages.");
    startTimer();
  } catch (error) {
    console.error("SEND OTP ERROR:", error.code, error.message);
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
      await FirebaseAuthentication.confirmVerificationCode({
        verificationId,
        verificationCode: code
      });
    } else {
      if (!confirmationResult) throw new Error("Please request a new OTP.");
      await confirmationResult.confirm(code);
    }
    busy = false;
  } catch (error) {
    console.error("VERIFY OTP ERROR:", error.code, error.message);
    busy = false;
    showOtp(friendlyError(error));
  }
}

function friendlyError(error) {
  const combined = `${error?.code || ""} ${error?.message || ""}`;
  if (/invalid-phone-number/i.test(combined)) return "Invalid mobile number. Please check and try again.";
  if (/too-many-requests/i.test(combined)) return "Too many attempts. Please wait before trying again.";
  if (/invalid-verification-code/i.test(combined)) return "Incorrect OTP. Please try again.";
  if (/captcha|recaptcha/i.test(combined)) return "Security verification failed. Refresh and try again.";
  if (/quota-exceeded/i.test(combined)) return "SMS quota exceeded. Please try again later.";
  if (/operation-not-allowed/i.test(combined)) return "Phone authentication is not enabled in Firebase.";
  if (/unauthorized-domain/i.test(combined)) return "This website domain is not authorized in Firebase.";
  if (/network-request-failed/i.test(combined)) return "Network error. Check your internet connection.";
  return error?.message || "Something went wrong. Please try again.";
}

function showHome(user) {
  stopTimer();
  const number = user.phoneNumber || `+91${phoneNumber}`;

  shell(`
    <section class="home-card">
      <div class="home-kicker">YOU'RE IN THE GAME</div>
      <div class="home-logo">${icon("cricket")}</div>
      <h1>Welcome to <em>Cricket 11.</em></h1>
      <p>Your mobile number has been verified successfully.</p>
      <div class="profile-line">
        <span class="avatar">C11</span>
        <div><b>Cricket 11 Member</b><small>${escapeHTML(number)}</small></div>
        <span class="verified">VERIFIED ✓</span>
      </div>
      <div class="coming-soon"><span class="pulse"></span> YOUR CRICKET EXPERIENCE STARTS HERE</div>
      <button class="secondary-btn" id="logout">${icon("logout")} Sign out</button>
    </section>`);

  document.querySelector("#logout").addEventListener("click", async () => {
    try {
      if (isNative) await FirebaseAuthentication.signOut();
      else await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  });
}

// Web and Android keep their own Firebase authentication state listeners.
if (isNative) {
  FirebaseAuthentication.addListener("authStateChange", event => {
    if (event.user) showHome(event.user);
    else showLogin();
  });

  FirebaseAuthentication.getCurrentUser()
    .then(({ user }) => user ? showHome(user) : showLogin())
    .catch(error => {
      console.error("Native auth state error:", error);
      showLogin();
    });
} else {
  onAuthStateChanged(auth, user => user ? showHome(user) : showLogin());
}

if (!firebaseConfigured) {
  console.warn("Cricket 11: Firebase configuration is missing.");
}
