import { useEffect, useRef, useState } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";

/**
 * index.html sets data-theme on <html> before first paint (saved choice, else
 * the system setting), so start from that to avoid a flash.
 */
function readInitialTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/** Light/dark theme: starts from the system setting, remembers an explicit choice. */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const fadeTimer = useRef<number | undefined>(undefined);

  const setTheme = (next: Theme) => {
    // Let colours fade for a moment instead of snapping (the .theme-fade rule is in index.css).
    const root = document.documentElement;
    root.classList.add("theme-fade");
    window.clearTimeout(fadeTimer.current);
    fadeTimer.current = window.setTimeout(() => root.classList.remove("theme-fade"), 600);
    setThemeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage blocked: the switch still works for this visit.
    }
  };

  return [theme, setTheme] as const;
}
