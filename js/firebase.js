import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyA_1H4b7UX1D1QCiCaLrDw-NccY1nRogfQ",
  authDomain: "estateflow-fc56f.firebaseapp.com",
  databaseURL: "https://estateflow-fc56f-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "estateflow-fc56f",
  storageBucket: "estateflow-fc56f.firebasestorage.app",
  messagingSenderId: "1033786933352",
  appId: "1:1033786933352:web:c7ae681ea68790a29b7bdd",
  measurementId: "G-HM5GJYC6G7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication & Realtime Database
const auth = getAuth(app);
const db = getDatabase(app);

export { app, auth, db };