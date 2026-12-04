import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import {
  ref,
  get,
  set,
  onValue
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-database.js";

export function waitForUser() {
  return new Promise((resolve) => {
    if (auth.currentUser) {
      resolve(auth.currentUser);
      return;
    }
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      resolve(user || null);
    });
  });
}

function getUserPath(uid, key) {
  return `users/${uid}/${key}`;
}

export async function loadCloudData(uid, key, fallback) {
  if (!uid) return fallback;
  try {
    const snap = await get(ref(db, getUserPath(uid, key)));
    return snap.exists() ? snap.val() : fallback;
  } catch (err) {
    console.warn(`RTDB read failed for ${key}:`, err);
    return fallback;
  }
}

export async function saveCloudData(uid, key, value) {
  if (!uid) return;
  await set(ref(db, getUserPath(uid, key)), value);
}

export function subscribeCloudData(uid, key, onData) {
  if (!uid) return () => { };
  const dataRef = ref(db, getUserPath(uid, key));
  return onValue(dataRef, (snap) => {
    if (snap.exists()) {
      onData(snap.val());
    }
  });
}