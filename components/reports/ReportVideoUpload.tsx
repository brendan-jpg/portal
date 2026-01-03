// components/reports/ReportVideoUpload.tsx
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

type Props = {
  companyId: string;
  projectId: string;
  cycleId: string;
  currentVideoUrl?: string | null;
};

// Helper to extract video ID from Loom URL
function extractVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Extract from loom.com/share/VIDEO_ID or loom.com/embed/VIDEO_ID
  const match = trimmed.match(/loom\.com\/(share|embed)\/([a-zA-Z0-9]+)/);
  if (match) return match[2];

  return null;
}

// Helper to get display URL from stored embed URL
function getDisplayUrl(embedUrl: string | null | undefined): string {
  if (!embedUrl) return "";
  // Convert embed URL back to share URL for display
  return embedUrl.replace('/embed/', '/share/');
}

export default function ReportVideoUpload({
  companyId,
  projectId,
  cycleId,
  currentVideoUrl,
}: Props) {
  const router = useRouter();
  const [videoUrl, setVideoUrl] = React.useState(getDisplayUrl(currentVideoUrl));
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState("");

  // Update local state when prop changes
  React.useEffect(() => {
    setVideoUrl(getDisplayUrl(currentVideoUrl));
  }, [currentVideoUrl]);

  async function handleSave() {
    const id = extractVideoId(videoUrl);
    
    if (!id) {
      setError("Please enter a valid Loom URL (e.g., https://www.loom.com/share/...)");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const response = await fetch("/api/reports/upload-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId,
          projectId,
          cycleId,
          videoId: id, // Send just the ID
        }),
      });

      if (!response.ok) {
        const { error } = await response.json();
        throw new Error(error || "Failed to save video");
      }

      router.refresh();
    } catch (e: any) {
      setError(e?.message ?? "Failed to save video");
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    if (!confirm("Remove this video from the report?")) return;

    setUploading(true);
    setError("");

    try {
      const response = await fetch("/api/reports/upload-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId,
          projectId,
          cycleId,
          videoId: null, // Remove video
        }),
      });

      if (!response.ok) {
        const { error } = await response.json();
        throw new Error(error || "Failed to remove video");
      }

      setVideoUrl("");
      router.refresh();
    } catch (e: any) {
      setError(e?.message ?? "Failed to remove video");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="field-gap">
      <div className="label">Loom Video</div>
      <input
        type="url"
        className="input"
        value={videoUrl}
        onChange={(e) => {
          setVideoUrl(e.target.value);
          setError("");
        }}
        placeholder="https://www.loom.com/share/..."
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
          onClick={handleSave}
          disabled={!videoUrl.trim() || uploading}
        >
          {uploading ? "Saving..." : currentVideoUrl ? "Update Video" : "Upload Video"}
        </button>

        {currentVideoUrl && (
          <button
            type="button"
            className="upload-btn"
            onClick={handleRemove}
            disabled={uploading}
          >
            Remove
          </button>
        )}


      {currentVideoUrl && !error && (
        <div className="muted" style={{ marginTop: 6, fontSize: 12 }}>
          Current: {getDisplayUrl(currentVideoUrl)}
        </div>
      )}
    </div>
  );
}