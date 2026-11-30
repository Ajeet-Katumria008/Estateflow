// =====================================
// ESTATEFLOW GLOBAL 3-THEME CONTROLLER
// Themes: "default" (Navy Blue) -> "white" -> "black"
// =====================================

(function () {
  const STORAGE_KEY = "estateFlowTheme";
  const THEMES = ["default", "white", "black"];

  function normalizeTheme(theme) {
    if (theme === "light") return "white";
    if (theme === "dark") return "default";
    return THEMES.includes(theme) ? theme : "default";
  }

  function getSavedTheme() {
    try {
      return normalizeTheme(localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      return "default";
    }
  }

  function applyTheme(theme) {
    const validTheme = normalizeTheme(theme);

    document.body.classList.remove("light-theme", "theme-white", "theme-black");

    if (validTheme === "white") {
      document.body.classList.add("theme-white", "light-theme");
    } else if (validTheme === "black") {
      document.body.classList.add("theme-black");
    }

    document.documentElement.setAttribute("data-theme", validTheme);

    try {
      localStorage.setItem(STORAGE_KEY, validTheme);
    } catch (error) {
      console.warn("Unable to save theme preference:", error);
    }

    window.dispatchEvent(
      new CustomEvent("estateflow:themechange", {
        detail: { theme: validTheme }
      })
    );

    return validTheme;
  }

  function cycleTheme() {
    const current = getSavedTheme();
    const nextIndex = (THEMES.indexOf(current) + 1) % THEMES.length;
    return applyTheme(THEMES[nextIndex]);
  }

  window.EstateFlowTheme = {
    THEMES,
    getTheme: getSavedTheme,
    setTheme: applyTheme,
    toggleTheme: cycleTheme,
    cycleTheme
  };

  // Apply immediately on page load
  applyTheme(getSavedTheme());

  // Sync automatically if theme changes in another open tab
  window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEY) {
      applyTheme(event.newValue);
    }
  });
})();