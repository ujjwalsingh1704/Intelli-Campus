import { useState } from "react";
import { NavLink } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

const SETTINGS_TABS = [
  { to: "/admin/settings/profile", label: "Profile" },
  { to: "/admin/settings/security", label: "Security" },
  { to: "/admin/settings/notifications", label: "Notifications" },
  { to: "/admin/settings/voice", label: "Voice AI" },
  { to: "/admin/settings/preferences", label: "Preferences" },
  { to: "/admin/settings/appearance", label: "Appearance" },
];

export function SettingsTabs() {
  return (
    <div className="flex flex-wrap gap-2 border-b border-line pb-3">
      {SETTINGS_TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              isActive
                ? "bg-primary text-white"
                : "border border-line bg-card text-muted hover:text-ink"
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
  );
}

export function SettingsSavedBanner({ message }) {
  if (!message) return null;
  return (
    <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function usePersistedSettings(storageKey, defaultValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return { ...defaultValue, ...JSON.parse(raw) };
    } catch {
      // ignore parse errors
    }
    return defaultValue;
  });
  const [savedMsg, setSavedMsg] = useState("");

  const saveSettings = (msg = "Settings saved successfully.") => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // ignore storage errors
    }
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(""), 3500);
  };

  return { value, setValue, savedMsg, saveSettings };
}
