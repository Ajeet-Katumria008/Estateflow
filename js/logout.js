// =====================================
// ESTATEFLOW LOGOUT HANDLER
// =====================================

import { auth } from "./firebase.js";
import { signOut } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

const logoutTitle = document.getElementById("logoutTitle");
const logoutMessage = document.getElementById("logoutMessage");

// Keys safe to clear on logout while keeping EstateFlow data intact
const SESSION_AUTH_KEYS = [
  "estateFlowUser",
  "estateFlowActiveUser",
  "estateFlowAuthToken"
];

function clearSessionAuthState() {
  try {
    sessionStorage.clear();
  } catch (error) {
    console.warn("Unable to clear sessionStorage:", error);
  }

  SESSION_AUTH_KEYS.forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn(`Unable to remove ${key}:`, error);
    }
  });
}

async function performLogout() {
  clearSessionAuthState();

  try {
    await signOut(auth);
  } catch (error) {
    console.warn("Firebase signOut notice:", error);
  }

  if (logoutTitle) {
    logoutTitle.textContent = "Logged Out";
  }

  if (logoutMessage) {
    logoutMessage.textContent = "You have been signed out. Redirecting to login...";
  }

  setTimeout(() => {
    window.location.replace("login.html");
  }, 800);
}

performLogout();