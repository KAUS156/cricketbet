<<<<<<< HEAD
=======

>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
<<<<<<< HEAD
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "PASTE_FIREBASE_WEB_API_KEY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "PASTE_PROJECT_ID.firebaseapp.com",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://PASTE_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "PASTE_PROJECT_ID",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "PASTE_PROJECT_ID.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "PASTE_SENDER_ID",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "PASTE_APP_ID",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || undefined
};

export const firebaseConfigured =
  !firebaseConfig.apiKey.startsWith("PASTE_") &&
  !firebaseConfig.projectId.startsWith("PASTE_");

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
=======
  apiKey: "AIzaSyAxXqVtM97QD8bGs6A-uDk0h50ThXvtHDc",
  authDomain: "upheld-welder-419114.firebaseapp.com",
  databaseURL: "https://upheld-welder-419114-default-rtdb.firebaseio.com",
  projectId: "upheld-welder-419114",
  storageBucket: "upheld-welder-419114.firebasestorage.app",
  messagingSenderId: "1008059113073",
  appId: "1:1008059113073:web:ba7fe255d62fe3720005d0",
  measurementId: "G-R9JF9VYYJ3"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const firebaseConfigured = true;
export default app;
>>>>>>> 10f8c836d7f72b4b1d7981237c3620ffb3a35d01
