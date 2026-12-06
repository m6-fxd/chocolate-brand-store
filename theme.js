(() => {
  const storageKey = "cacao-co-theme";
  const root = document.documentElement;
  let theme = "light";
  try {
    theme = localStorage.getItem(storageKey) === "dark" ? "dark" : "light";
  } catch {
    theme = "light";
  }
  root.dataset.theme = theme;

  function updateToggle(button) {
    const darkMode = root.dataset.theme === "dark";
    button.setAttribute("aria-label", `Switch to ${darkMode ? "light" : "dark"} mode`);
    button.setAttribute("aria-pressed", String(darkMode));
    button.title = `Switch to ${darkMode ? "light" : "dark"} mode`;
  }

  function initThemeToggle() {
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      updateToggle(button);
      button.addEventListener("click", () => {
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(storageKey, root.dataset.theme);
        } catch {
          // Keep the selected theme for this page even when storage is unavailable.
        }
        document.querySelectorAll("[data-theme-toggle]").forEach(updateToggle);
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThemeToggle, { once: true });
  } else {
    initThemeToggle();
  }
})();
