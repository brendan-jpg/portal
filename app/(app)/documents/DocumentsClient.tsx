"use client";

import * as React from "react";
import DrivePickerButton from "@/components/google/DrivePickerButton";

export default function DocumentsClient() {
  const [picked, setPicked] = React.useState<any[]>([]);
  const [saving, setSaving] = React.useState(false);

  async function handlePicked(files: any[]) {
    setPicked(files);

    // Save to your DB (server route)
    setSaving(true);
    try {
      const res = await fetch("/api/google/drive/selected", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files }),
      });
      if (!res.ok) throw new Error("Failed saving selected files");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1>Documents</h1>

      <DrivePickerButton onPicked={handlePicked} />

      {saving && <p>Saving…</p>}

      <pre style={{ whiteSpace: "pre-wrap" }}>
        {JSON.stringify(picked, null, 2)}
      </pre>
    </div>
  );
}
