
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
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
