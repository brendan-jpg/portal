"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/icons";
import Switch from "@/components/ui/Switch";

function getInitialDark(): boolean {
  if (typeof window === "undefined") return false;
  return document.documentElement.getAttribute("data-theme") === "dark";
}

export default function SettingsPanel() {
  const router = useRouter();
  const [darkMode, setDarkMode] = React.useState(getInitialDark);

  React.useEffect(() => {
    const theme = darkMode ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [darkMode]);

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
          <div className="panel-setting-row">
            <div className="panel-setting-meta">
              <div className="panel-setting-label">Theme</div>
              <div className="muted">Light / Dark mode</div>
            </div>

            <Switch
              value={darkMode}
              onChange={setDarkMode}
              leftLabel="Light"
              rightLabel="Dark"
              ariaLabel="Theme toggle"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
