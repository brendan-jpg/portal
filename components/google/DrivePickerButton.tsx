"use client";

import React from "react";

declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

type PickedFile = {
  id: string;
  name?: string;
  mimeType?: string;
  url?: string;
};

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) return resolve();

    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

function GoogleDriveIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {/* Triangle-ish Drive mark (uses currentColor so it inherits) */}
      <path d="M7.7 3.4 2.3 12.7c-.2.4-.2.9 0 1.3l5.4 9.3c.2.4.6.7 1.1.7h10.8c.5 0 .9-.3 1.1-.7l5.4-9.3c.2-.4.2-.9 0-1.3L20.7 3.4c-.2-.4-.6-.7-1.1-.7H8.8c-.5 0-.9.3-1.1.7zm2 .6h8.8l4.8 8.3-2.4 4.1H8.3L5.9 12.3 9.7 4z" />
      <path d="M9.2 4.2 5.5 10.8l2.4 4.1 4.8-8.3H9.2z" />
      <path d="M18.5 4.2h-5l4.8 8.3h4.9L18.5 4.2z" />
      <path d="M7.9 14.9l-2.4-4.1L3.1 15l4.8 8.3 2.4-4.1-2.4-4.3z" />
      <path d="M20.9 12.5h-4.9l-2.4 4.1H18l2.9-4.1z" />
      <path d="M10.3 23.3H19l2.4-4.1H12.7l-2.4 4.1z" />
    </svg>
  );
}

export default function DrivePickerButton({
  onPicked,
}: {
  onPicked: (files: PickedFile[]) => void;
}) {
  const [ready, setReady] = React.useState(false);
  const tokenRef = React.useRef<string | null>(null);

  const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID!;
  const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_API_KEY!;
  // Your project number (not the “project id string”). You can find it in GCP.
  const APP_ID = process.env.NEXT_PUBLIC_GOOGLE_APP_ID!;

  // Choose the least-permission scope you need:
  const SCOPE = "https://www.googleapis.com/auth/drive.readonly";

  React.useEffect(() => {
    (async () => {
      // Google APIs (gapi) + Google Identity Services
      await Promise.all([
        loadScript("https://apis.google.com/js/api.js"),
        loadScript("https://accounts.google.com/gsi/client"),
      ]);

      // Load the picker library
      await new Promise<void>((resolve) => {
        window.gapi.load("picker", { callback: resolve });
      });

      setReady(true);
    })().catch((e) => {
      console.error(e);
    });
  }, []);

  async function getAccessToken(): Promise<string> {
    if (tokenRef.current) return tokenRef.current;

    return new Promise<string>((resolve, reject) => {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPE,
        callback: (resp: any) => {
          if (resp?.access_token) {
            tokenRef.current = resp.access_token;
            resolve(resp.access_token);
          } else {
            reject(new Error("No access_token returned"));
          }
        },
        error_callback: (err: any) => reject(err),
      });

      tokenClient.requestAccessToken({ prompt: "consent" });
    });
  }

  async function openPicker() {
    const accessToken = await getAccessToken();

    const picker = new window.google.picker.PickerBuilder()
      .setAppId(APP_ID)
      .setDeveloperKey(API_KEY)
      .setOAuthToken(accessToken)
      .addView(window.google.picker.ViewId.DOCS) // files
      // .addView(window.google.picker.ViewId.FOLDERS) // folders (optional)
      .setCallback((data: any) => {
        if (data.action !== window.google.picker.Action.PICKED) return;

        const docs = data.docs || [];
        const files: PickedFile[] = docs.map((d: any) => ({
          id: d.id,
          name: d.name,
          mimeType: d.mimeType,
          url: d.url,
        }));

        onPicked(files);
      })
      .build();

    picker.setVisible(true);
  }

  return (
    <button
      disabled={!ready}
      onClick={openPicker}
      className="btn"
      type="button"
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.5rem",
        }}
      >
        <GoogleDriveIcon />
        {ready ? "Pick from Google Drive" : "Loading Google Picker…"}
      </span>
    </button>
  );
}
