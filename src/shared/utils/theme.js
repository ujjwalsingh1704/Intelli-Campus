export const APPEARANCE_STORAGE_KEY = "intelli_campus_appearance";

const ACCENT_PALETTES = {
  blue: { primary: "20 71 149", hover: "11 44 93" },
  indigo: { primary: "79 70 229", hover: "67 56 202" },
  emerald: { primary: "5 150 105", hover: "4 120 87" },
  slate: { primary: "51 65 85", hover: "30 41 59" },
};

export function applyAppearanceSettings(settings = {}) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  const theme = settings.theme || "light";
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  root.classList.toggle("dark", isDark);
  root.style.colorScheme = isDark ? "dark" : "light";

  const palette = ACCENT_PALETTES[settings.accent] || ACCENT_PALETTES.blue;
  root.style.setProperty("--color-primary", palette.primary);
  root.style.setProperty("--color-primary-hover", palette.hover);

  root.classList.toggle("density-compact", settings.density === "compact");
  root.classList.toggle("no-animations", settings.animations === false);
}

export function getSavedAppearanceSettings() {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return {
    animations: true,
    theme: "light",
    density: "comfortable",
    accent: "blue",
  };
}

export function initAppearanceFromStorage() {
  const settings = getSavedAppearanceSettings();
  applyAppearanceSettings(settings);
  return settings;
}
