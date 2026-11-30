import { auth } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";


// ===================================
// 1. HERO IMAGE SLIDER
// ===================================

const sliderImages = [
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1600&q=80"
];

const heroImage = document.querySelector("#heroImage");

if (heroImage && sliderImages.length > 0) {

  let currentImage = 0;

  heroImage.src = sliderImages[currentImage];

  const imageInterval = setInterval(() => {

    heroImage.classList.add("fade-out");

    setTimeout(() => {

      currentImage =
        (currentImage + 1) % sliderImages.length;

      heroImage.src = sliderImages[currentImage];

      heroImage.classList.remove("fade-out");

    }, 600);

  }, 5000);

}


// ===================================
// 2. DOM ELEMENTS
// ===================================

const loginForm = document.querySelector("#loginForm");

const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");

const loginButton = document.querySelector("#loginButton");

const googleButton = document.querySelector("#googleLogin");

const forgotPasswordButton =
  document.querySelector("#forgotPassword");

const registerLink =
  document.querySelector("#registerLink");

const registerPrompt =
  document.querySelector("#registerPrompt");

const formTitle =
  document.querySelector("#formTitle");

const formSubtitle =
  document.querySelector("#formSubtitle");

const loginMessage =
  document.querySelector("#loginMessage");

const togglePasswordButton =
  document.querySelector("#togglePassword");

let isRegisterMode = false;


// ===================================
// 3. SHOW MESSAGE
// ===================================

function showMessage(message, type = "") {

  if (!loginMessage) return;

  loginMessage.textContent = message;

  loginMessage.className = "login-message";

  if (type) {
    loginMessage.classList.add(type);
  }

}


// ===================================
// 4. CLEAR MESSAGE
// ===================================

function clearMessage() {
  showMessage("");
}


// ===================================
// 5. BUTTON LOADING
// ===================================

function setLoading(button, isLoading, originalText) {

  if (!button) return;

  button.disabled = isLoading;

  button.textContent = isLoading
    ? "Please wait..."
    : originalText;

}


// ===================================
// 6. FIREBASE ERROR HANDLING
// ===================================

function getErrorMessage(error) {

  console.error("Firebase Authentication Error:", error);

  switch (error.code) {

    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/user-not-found":
    case "auth/invalid-credential":
      return "Invalid email or password.";

    case "auth/wrong-password":
      return "Incorrect password.";

    case "auth/email-already-in-use":
      return "This email is already registered.";

    case "auth/weak-password":
      return "Password must contain at least 6 characters.";

    case "auth/operation-not-allowed":
      return "This authentication method is not enabled in Firebase.";

    case "auth/popup-closed-by-user":
      return "Google login was cancelled.";

    case "auth/popup-blocked":
      return "Your browser blocked the Google login popup. Allow popups and try again.";

    case "auth/cancelled-popup-request":
      return "Another Google login popup is already open.";

    case "auth/unauthorized-domain":
      return "This website domain is not authorized in Firebase. Add your domain in Firebase Authentication settings.";

    case "auth/configuration-not-found":
      return "Firebase Authentication is not configured correctly.";

    case "auth/operation-not-supported-in-this-environment":
      return "Google login is not supported in this browser environment.";

    case "auth/network-request-failed":
      return "Network error. Check your internet connection.";

    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";

    case "auth/user-disabled":
      return "This account has been disabled.";

    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email using another login method.";

    case "auth/credential-already-in-use":
      return "This Google account is already linked to another account.";

    default:
      return error.message || "Something went wrong. Please try again.";
  }

}


// ===================================
// 7. LOGIN / REGISTER
// ===================================

if (loginForm) {

  loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {

      showMessage(
        "Please enter your email and password.",
        "error"
      );

      return;

    }

    if (password.length < 6) {

      showMessage(
        "Password must contain at least 6 characters.",
        "error"
      );

      return;

    }


    const originalButtonText = isRegisterMode
      ? "Create Account"
      : "Login";

    setLoading(
      loginButton,
      true,
      originalButtonText
    );

    showMessage(
      isRegisterMode
        ? "Creating your account..."
        : "Signing in...",
      "loading"
    );


    try {

      if (isRegisterMode) {

        // CREATE ACCOUNT

        await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

        showMessage(
          "Account created successfully!",
          "success"
        );

      } else {

        // LOGIN

        await signInWithEmailAndPassword(
          auth,
          email,
          password
        );

        showMessage(
          "Login successful!",
          "success"
        );

      }


      // REDIRECT AFTER SUCCESSFUL AUTHENTICATION

      window.location.href = "dashboard.html";


    } catch (error) {

      showMessage(
        getErrorMessage(error),
        "error"
      );

    } finally {

      setLoading(
        loginButton,
        false,
        isRegisterMode
          ? "Create Account"
          : "Login"
      );

    }

  });

}


// ===================================
// 8. REGISTER MODE
// ===================================

if (registerLink) {

  registerLink.addEventListener("click", (event) => {

    event.preventDefault();

    isRegisterMode = !isRegisterMode;

    clearMessage();


    // TITLE

    formTitle.textContent = isRegisterMode
      ? "Create Account"
      : "Welcome!";


    // SUBTITLE

    formSubtitle.textContent = isRegisterMode
      ? "Create your EstateFlow account"
      : "Sign in to EstateFlow";


    // SUBMIT BUTTON

    loginButton.textContent = isRegisterMode
      ? "Create Account"
      : "Login";


    // REGISTER TEXT

    registerPrompt.textContent = isRegisterMode
      ? "Already have an account?"
      : "Don't have an account?";


    // REGISTER LINK

    registerLink.textContent = isRegisterMode
      ? "Login"
      : "Register";


    // PASSWORD AUTOCOMPLETE

    passwordInput.autocomplete = isRegisterMode
      ? "new-password"
      : "current-password";


    // PASSWORD PLACEHOLDER

    passwordInput.placeholder = isRegisterMode
      ? "Create password"
      : "Enter password";


    // CLEAR PASSWORD

    passwordInput.value = "";

  });

}


// ===================================
// 9. GOOGLE LOGIN
// ===================================

if (googleButton) {

  googleButton.addEventListener("click", async () => {

    const provider = new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: "select_account"
    });


    googleButton.disabled = true;

    showMessage(
      "Connecting to Google...",
      "loading"
    );


    try {

      const result = await signInWithPopup(
        auth,
        provider
      );


      // CHECK SUCCESSFUL LOGIN

      if (result.user) {

        showMessage(
          "Google login successful!",
          "success"
        );


        // REDIRECT

        window.location.href = "dashboard.html";

      }


    } catch (error) {

      showMessage(
        getErrorMessage(error),
        "error"
      );

    } finally {

      googleButton.disabled = false;

    }

  });

}


// ===================================
// 10. FORGOT PASSWORD
// ===================================

if (forgotPasswordButton) {

  forgotPasswordButton.addEventListener(
    "click",
    async () => {

      const email = emailInput.value.trim();


      if (!email) {

        showMessage(
          "Enter your email address first.",
          "error"
        );

        emailInput.focus();

        return;

      }


      try {

        forgotPasswordButton.disabled = true;

        showMessage(
          "Sending password reset email...",
          "loading"
        );


        await sendPasswordResetEmail(
          auth,
          email
        );


        showMessage(
          "Password reset email sent. Check your inbox.",
          "success"
        );


      } catch (error) {

        showMessage(
          getErrorMessage(error),
          "error"
        );

      } finally {

        forgotPasswordButton.disabled = false;

      }

    }
  );

}


// ===================================
// 11. SHOW / HIDE PASSWORD
// ===================================

if (togglePasswordButton && passwordInput) {

  togglePasswordButton.addEventListener("click", () => {

    const isPassword =
      passwordInput.type === "password";


    passwordInput.type = isPassword
      ? "text"
      : "password";


    togglePasswordButton.textContent =
      isPassword
        ? "Hide"
        : "Show";

  });

}