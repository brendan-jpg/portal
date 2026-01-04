"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/icons";
import Switch from "@/components/ui/Switch";

/**
 * Appearance state lives on <html>:
 *   data-theme = "light" | "dark"
 *   data-bg    = "none" | "dots" | "grid" | "diagonal"
 *
 * Background patterns are applied to <body> via CSS.
 */

type Theme = "light" | "dark";
type BgPattern = "none" | "dots" | "grid" | "diagonal";

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";

  const stored = localStorage.getItem("theme");
  if (stored === "light" || stored === "dark") return stored;

  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

function getInitialBg(): BgPattern {
  if (typeof window === "undefined") return "none";

  const stored = localStorage.getItem("bg-pattern");
  if (stored === "none" || stored === "dots" || stored === "grid" || stored === "diagonal") {
    return stored;
  }

  const attr = document.documentElement.getAttribute("data-bg");
  if (attr === "none" || attr === "dots" || attr === "grid" || attr === "diagonal") {
    return attr;
  }

  return "none";
}

export default function SettingsPanel() {
  const router = useRouter();

  const [theme, setTheme] = React.useState<Theme>(getInitialTheme);
  const [bgPattern, setBgPattern] = React.useState<BgPattern>(getInitialBg);

  const darkMode = theme === "dark";

  React.useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  React.useEffect(() => {
    document.documentElement.setAttribute("data-bg", bgPattern);
    localStorage.setItem("bg-pattern", bgPattern);
  }, [bgPattern]);

  return (
    <div className="panel-overlay" role="dialog" aria-label="Settings">
      <button
        type="button"
        className="panel-backdrop"
        onClick={() => router.back()}
        aria-label="Close"
      />

      <div className="panel-sheet">
        <div className="panel-header">
          <div className="panel-title">Settings</div>

          <button
            type="button"
            className="panel-close"
            onClick={() => router.back()}
            aria-label="Close settings"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="panel-body">
          {/* Theme */}
          <div className="panel-setting-row">
            <div className="panel-setting-meta">
              <div className="panel-setting-label">Theme</div>
              <div className="muted">Light / Dark mode</div>
            </div>

            <Switch
              value={darkMode}
              onChange={(val) => setTheme(val ? "dark" : "light")}
              leftLabel="Light"
              rightLabel="Dark"
              ariaLabel="Theme toggle"
            />
          </div>

          {/* Background pattern */}
          <div className="panel-setting-row-2">
            <div className="panel-setting-meta">
              <div className="panel-setting-label">Background</div>
            </div>
                                      <div className="bg-picker" role="group" aria-label="Background pattern">
              {([
                { id: "none", label: "None" },
                { id: "dots", label: "Dots" },
                { id: "grid", label: "Grid" },
                { id: "diagonal", label: "Diagonal" },
                
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`bg-option ${bgPattern === opt.id ? "is-active" : ""}`}
                  onClick={() => setBgPattern(opt.id)}
                  aria-pressed={bgPattern === opt.id}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            </div>
          
        </div>
      </div>
    </div>
  );
}
