// ==============================
// ESTATEFLOW SETTINGS
// ==============================

document.addEventListener("DOMContentLoaded", function () {

  // ==============================
  // TOAST MESSAGE
  // ==============================

  const toast = document.getElementById("toast");
  const toastMessage = document.getElementById("toastMessage");

  let toastTimer;

  function showToast(message) {
    if (!toast || !toastMessage) return;

    toastMessage.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 3000);
  }


  // ==============================
  // THEME (3 THEMES: DEFAULT BLUE, WHITE, BLACK)
  // ==============================

  const themeToggle = document.getElementById("themeToggle");
  const defaultThemeOption = document.getElementById("defaultThemeOption");
  const whiteThemeOption = document.getElementById("whiteThemeOption");
  const blackThemeOption = document.getElementById("blackThemeOption");

  const THEME_LABELS = {
    default: "Default Blue",
    white: "White",
    black: "Black"
  };

  function getCurrentTheme() {
    if (window.EstateFlowTheme && typeof window.EstateFlowTheme.getTheme === "function") {
      return window.EstateFlowTheme.getTheme();
    }
    return localStorage.getItem("estateFlowTheme") || "default";
  }

  function applyGlobalTheme(theme) {
    let activeTheme = theme;

    if (window.EstateFlowTheme && typeof window.EstateFlowTheme.setTheme === "function") {
      activeTheme = window.EstateFlowTheme.setTheme(theme);
    } else {
      document.body.classList.remove("light-theme", "theme-white", "theme-black");
      if (theme === "white") {
        document.body.classList.add("theme-white", "light-theme");
      } else if (theme === "black") {
        document.body.classList.add("theme-black");
      }
      localStorage.setItem("estateFlowTheme", theme);
    }

    updateThemeUI(activeTheme);
    return activeTheme;
  }

  function cycleGlobalTheme() {
    if (window.EstateFlowTheme && typeof window.EstateFlowTheme.cycleTheme === "function") {
      const next = window.EstateFlowTheme.cycleTheme();
      updateThemeUI(next);
      return next;
    }

    const order = ["default", "white", "black"];
    const current = getCurrentTheme();
    const next = order[(order.indexOf(current) + 1) % order.length];
    return applyGlobalTheme(next);
  }

  function updateThemeUI(theme) {
    if (themeToggle) {
      if (theme === "white") {
        themeToggle.innerHTML = `
          <i class="fa-solid fa-sun"></i>
          <span>White Theme</span>
        `;
      } else if (theme === "black") {
        themeToggle.innerHTML = `
          <i class="fa-solid fa-moon"></i>
          <span>Black Theme</span>
        `;
      } else {
        themeToggle.innerHTML = `
          <i class="fa-solid fa-palette"></i>
          <span>Default Blue</span>
        `;
      }
    }

    if (defaultThemeOption) {
      defaultThemeOption.classList.toggle("selected", theme === "default");
    }

    if (whiteThemeOption) {
      whiteThemeOption.classList.toggle("selected", theme === "white");
    }

    if (blackThemeOption) {
      blackThemeOption.classList.toggle("selected", theme === "black");
    }
  }

  // Initialize theme UI on load
  updateThemeUI(getCurrentTheme());

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const nextTheme = cycleGlobalTheme();
      showToast(`${THEME_LABELS[nextTheme] || "Theme"} theme activated across all pages`);
    });
  }

  if (defaultThemeOption) {
    defaultThemeOption.addEventListener("click", () => {
      applyGlobalTheme("default");
      showToast("Default Blue theme activated across all pages");
    });
  }

  if (whiteThemeOption) {
    whiteThemeOption.addEventListener("click", () => {
      applyGlobalTheme("white");
      showToast("White theme activated across all pages");
    });
  }

  if (blackThemeOption) {
    blackThemeOption.addEventListener("click", () => {
      applyGlobalTheme("black");
      showToast("Black theme activated across all pages");
    });
  }

  window.addEventListener("estateflow:themechange", (event) => {
    if (event.detail && event.detail.theme) {
      updateThemeUI(event.detail.theme);
    }
  });


  // ==============================
  // PROFILE SETTINGS
  // ==============================

  const profileForm = document.getElementById("profileForm");
  const userName = document.getElementById("userName");
  const userEmail = document.getElementById("userEmail");
  const userPhone = document.getElementById("userPhone");
  const settingsProfileName = document.getElementById("settingsProfileName");

  let savedProfile = {};
  try {
    savedProfile = JSON.parse(localStorage.getItem("estateFlowProfile") || "{}");
  } catch (error) {
    savedProfile = {};
  }

  if (userName) userName.value = savedProfile.name || "";
  if (userEmail) userEmail.value = savedProfile.email || "";
  if (userPhone) userPhone.value = savedProfile.phone || "";
  if (settingsProfileName && savedProfile.name) {
    settingsProfileName.textContent = savedProfile.name;
  }

  if (profileForm) {
    profileForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const profile = {
        name: (userName?.value || "").trim(),
        email: (userEmail?.value || "").trim(),
        phone: (userPhone?.value || "").trim()
      };

      localStorage.setItem("estateFlowProfile", JSON.stringify(profile));

      if (settingsProfileName) {
        settingsProfileName.textContent = profile.name || "Owner";
      }

      showToast("Profile saved successfully!");
    });
  }


  // ==============================
  // NOTIFICATIONS
  // ==============================

  const notificationElements = [
    "propertyNotifications",
    "transactionNotifications",
    "customerNotifications"
  ];

  let savedNotifications = {};
  try {
    savedNotifications = JSON.parse(localStorage.getItem("estateFlowNotifications") || "{}");
  } catch (error) {
    savedNotifications = {};
  }

  function saveNotifications() {
    const notifications = {};

    notificationElements.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        notifications[id] = el.checked;
      }
    });

    localStorage.setItem("estateFlowNotifications", JSON.stringify(notifications));
    showToast("Notification preferences updated!");
  }

  notificationElements.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;

    el.checked = savedNotifications[id] ?? true;
    el.addEventListener("change", saveNotifications);
  });


  // ==============================
  // PASSWORD
  // ==============================

  const passwordForm = document.getElementById("passwordForm");
  const currentPassword = document.getElementById("currentPassword");
  const newPassword = document.getElementById("newPassword");
  const confirmPassword = document.getElementById("confirmPassword");

  if (passwordForm) {
    passwordForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const currVal = currentPassword?.value || "";
      const nextVal = newPassword?.value || "";
      const confVal = confirmPassword?.value || "";

      if (!currVal || !nextVal || !confVal) {
        showToast("Please fill all password fields");
        return;
      }

      if (nextVal.length < 6) {
        showToast("New password must contain at least 6 characters");
        return;
      }

      if (nextVal !== confVal) {
        showToast("New passwords do not match");
        return;
      }

      showToast("Password form validated successfully!");
      passwordForm.reset();
    });
  }


  // ==============================
  // EXPORT DATA
  // ==============================

  const exportDataBtn = document.getElementById("exportDataBtn");

  if (exportDataBtn) {
    exportDataBtn.addEventListener("click", function () {
      const data = {};

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        const raw = localStorage.getItem(key);

        try {
          data[key] = JSON.parse(raw);
        } catch (error) {
          data[key] = raw;
        }
      }

      const jsonData = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonData], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "estateflow-backup.json";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);
      showToast("Data exported successfully!");
    });
  }

});