# Cricket 11 — Firebase OTP Web + Android + Render

Premium Priyam-inspired dark navy and gold Cricket 11 sign-in experience. The web build uses Firebase JavaScript Phone Authentication with reCAPTCHA. The Android build uses the Capacitor Firebase Authentication plugin.

## Requirements
- Node.js 20+ and npm
- Firebase project with Phone Authentication enabled
- Android Studio only if building the Android app

## 1. Firebase configuration

The supplied `.env` is prefilled with the Firebase Web App configuration provided for project `upheld-welder-419114`.

In Firebase Console:
1. Open Authentication → Sign-in method and enable **Phone**.
2. Open Authentication → Settings → Authorized domains.
3. Add the exact Render hostname after deployment, without `https://` or a path (example: `cricket-11.onrender.com`).
4. For local testing, add `localhost` and the LAN hostname/IP if testing from another device (example: `192.168.1.37`).
5. Check the SMS region policy allows India. Firebase phone authentication may require billing/SMS quota depending on current project policy.

Firebase Web API configuration is client-side configuration, not a service-account private key. Never put Firebase Admin service-account JSON in this frontend repository.

## 2. Run locally

```bash
npm install --legacy-peer-deps
npm run dev -- --host 0.0.0.0
```

Open the Vite URL, usually `http://localhost:5173`. For another device on the same network, use the computer's LAN IP and add that IP to Firebase Authorized domains.

## 3. Deploy on Render (Static Site)

This repository includes `render.yaml` for a Render Static Site. You can either use the Blueprint file or create a Static Site manually with:

- Build command: `npm install --legacy-peer-deps && npm run build`
- Publish directory: `dist`

Steps:
1. Push this folder to a GitHub repository.
2. In Render, choose **New → Static Site** and connect the repository (or use **New → Blueprint** to read `render.yaml`).
3. Deploy. Render will provide an `onrender.com` hostname.
4. Add that exact hostname to Firebase Authentication → Settings → Authorized domains.
5. Open the HTTPS Render URL and test phone OTP.

The `render.yaml` rewrite sends unknown paths to `index.html`, which is suitable for a single-page app.

## 4. Android setup

```bash
npm install --legacy-peer-deps
npm run build
npx cap add android
```

Register an Android app in Firebase using package name `in.cricket11.app`. Add SHA-1 and SHA-256 signing fingerprints, download `google-services.json`, and place it at `android/app/google-services.json`. Then run:

```bash
npx cap sync android
npx cap open android
```

Use Android Studio to build and run on a real device. Native OTP and browser OTP use separate authentication flows and should be tested separately.

## 5. Troubleshooting

- `auth/unauthorized-domain`: add the current hostname to Firebase Authorized domains.
- reCAPTCHA failure: use the HTTPS Render URL (or localhost for local development), check the browser console, and ensure the domain is authorized.
- `auth/operation-not-allowed`: enable Phone provider in Firebase Authentication.
- `auth/quota-exceeded` or `auth/too-many-requests`: check Firebase SMS quota, region policy, and throttling. Do not repeatedly request OTP.
- Use Firebase Authentication test phone numbers for development when appropriate.

## Scope

This package contains the Cricket 11 premium authentication foundation and deployment setup. It is not yet a live scores/matches product; cricket data modules and their data provider/API need to be integrated separately.
