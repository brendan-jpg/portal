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
    <button disabled={!ready} onClick={openPicker}>
      {ready ? "Pick from Google Drive" : "Loading Google Picker…"}
    </button>
  );
}
