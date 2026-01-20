// components/reports/ReportPdfUpload.tsx
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

type Props = {
  companyId: string;
  projectId: string;
  cycleId: string;
};

export default function ReportPdfUpload({
  companyId,
  projectId,
  cycleId,
}: Props) {
  const router = useRouter();
  const [file, setFile] = React.useState<File | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState("");

  async function handleUpload() {
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("companyId", companyId);
      formData.append("projectId", projectId);
      formData.append("cycleId", cycleId);

      const response = await fetch("/api/reports/upload-pdf", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const { error } = await response.json();
        throw new Error(error || "Upload failed");
      }

      setFile(null);
      // ✅ Refresh internally instead of via callback
      router.refresh();
    } catch (e: any) {
      setError(e?.message ?? "Failed to upload PDF");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="field">
      
      <input
        type="file"
        accept="application/pdf"
        style={{ maxWidth: 160 }}
        onChange={(e) => {
          const selected = e.target.files?.[0];
          if (selected && selected.type === "application/pdf") {
            setFile(selected);
            setError("");
          } else {
            setFile(null);
            setError("Please select a valid PDF file.");
          }
        }}
        disabled={uploading}
      />

      {error && (
        <div className="muted" style={{ marginTop: 6, color: "var(--danger)" }}>
          {error}
        </div>
      )}

      <button
        type="button"
        className="upload-btn"
        onClick={handleUpload}
        disabled={!file || uploading}
      >
        {uploading ? "Uploading..." : "Upload PDF"}
      </button>
    </div>
  );
}