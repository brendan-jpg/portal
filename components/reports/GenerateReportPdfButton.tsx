// components/reports/GenerateReportPdfButton.tsx
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

export default function GenerateReportPdfButton({
  cycleId,
}: {
  cycleId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  async function handleGenerate() {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cycleId }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error || "Failed to generate PDF");
      }

      router.refresh();
    } catch (e: any) {
      setError(e?.message ?? "Failed to generate PDF");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="field-gap">
      <div className="label">Generate Report PDF</div>

      {error ? (
        <div className="muted" style={{ marginTop: 6, color: "var(--danger)" }}>
          {error}
        </div>
      ) : null}

      <button
        type="button"
        className="upload-btn"
        style={{ marginTop: 10 }}
        onClick={handleGenerate}
        disabled={loading}
      >
        {loading ? "Generating..." : "Generate PDF"}
      </button>
    </div>
  );
}
