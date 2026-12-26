"use client";

import { useEffect, useState } from "react";
import { applyTheme, type Theme } from "../../lib/theme";
import { MoonIcon, SunIcon } from "./icons";

/** The theme currently on the page, read after hydration (the init script has already set it). */
function useTheme() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);
  const set = (next: Theme) => {
    applyTheme(next);
    setTheme(next);
  };
  return [theme, set] as const;
}

/** Nav button: shows the moon in light mode and the sun in dark mode, and flips between them. */
export function ThemeToggle() {
  const [theme, setTheme] = useTheme();
  return (
    <button
      type="button"
      aria-label="Dark mode"
      aria-pressed={theme === null ? undefined : theme === "dark"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-bg-fill2 text-text hover:bg-bg-fill4"
    >
      <MoonIcon className="dark:hidden" />
      <SunIcon className="hidden dark:block" />
    </button>
  );
}

/** Footer switch: sun, a two-state toggle, moon (Figma "theme-toggle"). */
export function ThemeSwitch() {
  const [theme, setTheme] = useTheme();
  return (
    <div className="flex h-9 items-center gap-2 rounded-full border border-border-soft-alpha bg-bg-base p-2 text-text-tertiary">
      <SunIcon width={18} height={18} aria-hidden="true" />
      <button
        type="button"
        role="switch"
        aria-label="Dark mode"
        aria-checked={theme === "dark"}
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="relative h-4 w-8 rounded-full bg-bg-fill4"
      >
        <span className="absolute top-0.5 left-0.5 size-3 rounded-full bg-text transition-transform motion-reduce:transition-none dark:translate-x-4" />
      </button>
      <MoonIcon width={18} height={18} aria-hidden="true" />
    </div>
  );
}
