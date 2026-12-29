"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

const STORAGE_KEY = "cooking-app-theme";

export default function ThemeToggle({ compact = false }) {
  const [theme, setTheme] = useState("dark");
  const [transition, setTransition] = useState(null); // "to-dark" | "to-light" | null

  // Restore saved theme on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
        document.documentElement.dataset.theme = saved;
        document.documentElement.classList.toggle("dark", saved === "dark");
      } else {
        document.documentElement.dataset.theme = "dark";
      }
    } catch {
      document.documentElement.dataset.theme = "dark";
    }
  }, []);

  function handleToggle() {
    if (transition) return;
    const next = theme === "dark" ? "light" : "dark";
    const anim = next === "dark" ? "to-dark" : "to-light";

    setTransition(anim);

    // Swap the actual page theme halfway through the sunset/sunrise arc
    window.setTimeout(() => {
      setTheme(next);
      document.documentElement.dataset.theme = next;
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {}
    }, 650);

    // Clear sky overlay after animation finishes
    window.setTimeout(() => {
      setTransition(null);
    }, 1550);
  }

  const isDark = theme === "dark";

  return (
    <>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        title={isDark ? "Sunrise: Light theme" : "Sunset: Dark theme"}
        className={`theme-toggle-btn inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D4A373]/40 bg-[#1A1A17]/85 font-semibold text-[#E6C39C] backdrop-blur-sm transition-all hover:border-[#D4A373] hover:bg-[#D4A373]/20 ${
          compact ? "px-2.5 py-1 text-[11px]" : "px-3.5 py-2 text-xs"
        }`}
      >
        <span className="relative h-3.5 w-3.5 flex items-center justify-center overflow-hidden">
          {isDark ? (
            <Sun className="h-3.5 w-3.5 text-[#F2C16B] transition-transform duration-500 rotate-0" aria-hidden="true" />
          ) : (
            <Moon className="h-3.5 w-3.5 text-[#C86D51] transition-transform duration-500 rotate-0" aria-hidden="true" />
          )}
        </span>
        <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
      </button>

      {/* Realistic Sunset / Sunrise Full-Screen Sky Overlay */}
      {transition && (
        <div
          aria-hidden="true"
          className={`sky-transition-overlay ${
            transition === "to-dark" ? "sky-to-dark" : "sky-to-light"
          }`}
        >
          {/* Horizon glow */}
          <div className="sky-horizon-glow" />

          {/* Twinkling stars (visible during twilight & night) */}
          <div className="sky-stars">
            <span style={{ top: "14%", left: "18%" }} />
            <span style={{ top: "22%", left: "34%" }} />
            <span style={{ top: "11%", left: "58%" }} />
            <span style={{ top: "26%", left: "74%" }} />
            <span style={{ top: "18%", left: "86%" }} />
            <span style={{ top: "32%", left: "12%" }} />
            <span style={{ top: "30%", left: "48%" }} />
            <span style={{ top: "38%", left: "66%" }} />
          </div>

          {/* Sun orb */}
          <div
            className={`celestial-orb orb-sun ${
              transition === "to-dark" ? "orb-set" : "orb-rise"
            }`}
          />

          {/* Moon orb */}
          <div
            className={`celestial-orb orb-moon ${
              transition === "to-dark" ? "orb-rise" : "orb-set"
            }`}
          >
            <div className="moon-crater" />
          </div>
        </div>
      )}
    </>
  );
}
