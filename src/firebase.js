
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    "AIzaSyAxXqVtM97QD8bGs6A-uDk0h50ThXvtHDc",

  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    "upheld-welder-419114.firebaseapp.com",

  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    "https://upheld-welder-419114-default-rtdb.firebaseio.com",

  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID ||
    "upheld-welder-419114",

  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    "upheld-welder-419114.firebasestorage.app",

  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    "1008059113073",

  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    "1:1008059113073:web:ba7fe255d62fe3720005d0",

  measurementId:
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ||
    "G-R9JF9VYYJ3"
};

export const firebaseConfigured =
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export default app;
