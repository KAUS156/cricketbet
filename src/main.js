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
<<<<<<< HEAD
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>'
=======
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>'
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
};

function escapeHTML(value) {
<<<<<<< HEAD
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
=======
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01
}

function shell(content) {
  app.innerHTML = `
<<<<<<< HEAD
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

function showLogin(message = "", value = phoneNumber) {
  const isError = /invalid|error|fail|wrong|exceed|not |unauthorized|quota/i.test(message);

  shell(`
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
            <input
              id="phone"
              type="tel"
              inputmode="numeric"
              autocomplete="tel-national"
              maxlength="10"
              value="${escapeHTML(value)}"
              placeholder="10-digit number"
              required
            />
          </div>
          <div id="recaptcha-container"></div>
          <button class="btn-primary" type="submit" ${busy ? "disabled" : ""}>
            ${busy ? "Sending OTP…" : "Continue"} ${icon("arrow")}
          </button>
        </form>

        <div class="msg ${isError ? "err" : ""}" role="status">${escapeHTML(message)}</div>

        <div class="divider">Or continue with</div>
        <div class="socials">
          <button type="button" class="social" id="google-btn">
            <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#EA4335" d="M5.27 14.3l-.87 3.24-3.18.07A11.96 11.96 0 0 1 0 12c0-1.99.49-3.87 1.35-5.53l2.83.52 1.24 2.81A7.16 7.16 0 0 0 4.84 12c0 .8.15 1.57.43 2.3z"/><path fill="#34A853" d="M23.5 12.27c0-.82-.07-1.42-.23-2.05H12v3.7h6.55c-.13.9-.56 2.23-1.61 3.13l2.61 2.02c1.56-1.44 2.45-3.56 2.45-6.8z"/><path fill="#4A90E2" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-2.61-2.02c-.72.48-1.69.96-3.34.96a7.16 7.16 0 0 1-6.76-4.94l-2.79 2.15C6.02 21.43 8.8 24 12 24z"/><path fill="#FBBC05" d="M5.24 14.3A7.2 7.2 0 0 1 4.84 12c0-.8.14-1.57.4-2.3L2.4 6.86A11.96 11.96 0 0 0 0 12c0 1.93.46 3.75 1.28 5.37l3.96-3.07z"/></svg>
            Google
          </button>
          <button type="button" class="social" id="fb-btn">
            <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#1877F2" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.49 0-1.95.93-1.95 1.89v2.26h3.32l-.53 3.49h-2.8V24C19.62 23.09 24 18.1 24 12.07z"/></svg>
            Facebook
          </button>
        </div>

        <p class="terms">
          By registering you agree to our
          <a href="#" data-static="terms">Terms and Conditions</a>
        </p>
      </section>
    </div>`);

  document.querySelector("#phone-form").addEventListener("submit", sendOtp);
  document.querySelectorAll("[data-static]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      showMessage("Please add your published " + a.dataset.static + " URL before launch.");
    })
  );
  document.querySelector("#google-btn")?.addEventListener("click", () =>
    showMessage("Google sign-in coming soon. Use phone OTP for now.")
  );
  document.querySelector("#fb-btn")?.addEventListener("click", () =>
    showMessage("Facebook sign-in coming soon. Use phone OTP for now.")
  );
}

function showOtp(message = "") {
  const isError = /invalid|error|fail|wrong|incorrect|expired/i.test(message);

  shell(`
    <div class="content" style="grid-template-columns:1fr;justify-items:center">
      <section class="auth-card centered">
        <button class="back" id="back" type="button">← Change number</button>
        <div class="otp-icon">${icon("shield")}</div>
        <h2>Enter Code</h2>
        <p class="card-sub">
          6-digit code sent to<br/><strong>+91 ${escapeHTML(phoneNumber)}</strong>
        </p>
        <form id="otp-form">
          <input
            class="otp-input"
            id="otp"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            placeholder="••••••"
            required
          />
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
=======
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
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01

  document.querySelector("#back").addEventListener("click", () => {
    stopTimer();
    confirmationResult = null;
    showLogin();
  });
  document.querySelector("#otp-form").addEventListener("submit", verifyOtp);
  document.querySelector("#resend").addEventListener("click", sendOtp);
<<<<<<< HEAD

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
=======
}

function showMessage(message) {
  const node = document.querySelector(".message");
  if (node) node.textContent = message;
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01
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
<<<<<<< HEAD
  const displayNum = number.replace("+91", "+91 ");
  const memberSince = new Date().toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric"
  });

  shell(`
    <div class="profile-wrap">
      <div class="profile-avatar-ring">
        <div class="profile-avatar">C11</div>
        <div class="profile-check">✓</div>
      </div>
      <h1>Cricket 11 Member</h1>
      <p>Welcome to your cricket universe</p>

      <div class="stats">
        <div class="stat"><div class="n">0</div><div class="l">Matches</div></div>
        <div class="stat"><div class="n">0</div><div class="l">Favorites</div></div>
        <div class="stat"><div class="n">1</div><div class="l">Level</div></div>
      </div>

      <div class="info-card">
        <h3>Account Info</h3>
        <div class="row">
          <div class="row-icon">${icon("phone")}</div>
          <div class="row-text">
            <b>${escapeHTML(displayNum)}</b>
            <small>Verified mobile number</small>
          </div>
          <span class="tag">VERIFIED</span>
        </div>
        <div class="row">
          <div class="row-icon">${icon("user")}</div>
          <div class="row-text">
            <b>Cricket 11 Member</b>
            <small>Account type</small>
          </div>
        </div>
        <div class="row">
          <div class="row-icon">${icon("calendar")}</div>
          <div class="row-text">
            <b>${memberSince}</b>
            <small>Member since</small>
          </div>
        </div>
      </div>

      <div class="banner">
        <span class="dot"></span>
        Live scores, teams & match insights coming soon
      </div>

      <button class="btn-out" id="logout" type="button">
        ${icon("logout")} Sign out
      </button>
    </div>`);
=======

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
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01

  document.querySelector("#logout").addEventListener("click", async () => {
    try {
      if (isNative) await FirebaseAuthentication.signOut();
      else await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  });
}

<<<<<<< HEAD
if (isNative) {
  FirebaseAuthentication.addListener("authStateChange", (event) => {
=======
// Web and Android keep their own Firebase authentication state listeners.
if (isNative) {
  FirebaseAuthentication.addListener("authStateChange", event => {
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01
    if (event.user) showHome(event.user);
    else showLogin();
  });

  FirebaseAuthentication.getCurrentUser()
<<<<<<< HEAD
    .then(({ user }) => (user ? showHome(user) : showLogin()))
    .catch((error) => {
=======
    .then(({ user }) => user ? showHome(user) : showLogin())
    .catch(error => {
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01
      console.error("Native auth state error:", error);
      showLogin();
    });
} else {
<<<<<<< HEAD
  onAuthStateChanged(auth, (user) => (user ? showHome(user) : showLogin()));
=======
  onAuthStateChanged(auth, user => user ? showHome(user) : showLogin());
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01
}

if (!firebaseConfigured) {
  console.warn("Cricket 11: Firebase configuration is missing.");
<<<<<<< HEAD
}
=======
}
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01
