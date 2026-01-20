// components/tasks/TaskDeliverablesPanel.tsx
"use client";

import * as React from "react";
import PmIcon from "../ui/icons";
import {
  addWorkCompletedLink,
  removeWorkCompletedLink,
  listWorkCompletedLinks,
  setWorkCompletedLinksFromPaste,
} from "@/lib/tasks/deliverables/actions";

function clean(v: string | null | undefined) {
  const s = (v ?? "").trim();
  return s.length ? s : null;
}

export default function TaskDeliverablesPanel({ taskId }: { taskId: string }) {
  const [links, setLinks] = React.useState<string[]>([]);
  const [url, setUrl] = React.useState("");
  const [bulk, setBulk] = React.useState("");
  const [err, setErr] = React.useState<string>("");
  const [busy, setBusy] = React.useState(false);
  const [bulkBusy, setBulkBusy] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const rows = await listWorkCompletedLinks(taskId);
        if (mounted) setLinks(rows as string[]);
      } catch (e: any) {
        if (mounted) setErr(e?.message ?? "Failed to load links.");
      }
    })();

    return () => {
      mounted = false;
    };
  }, [taskId]);

  async function onAdd() {
    if (busy || bulkBusy) return;

    setErr("");
    const u = clean(url);
    if (!u) {
      setErr("Paste a URL first.");
      return;
    }

    setBusy(true);
    try {
      await addWorkCompletedLink({ taskId, url: u });
      setLinks((prev) => (prev.includes(u) ? prev : [u, ...prev]));
      setUrl("");
    } catch (e: any) {
      setErr(e?.message ?? "Failed to add link.");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(u: string) {
    if (!u || busy || bulkBusy) return;

    setErr("");
    const snapshot = links;

    setLinks((prev) => prev.filter((x) => x !== u));

    try {
      await removeWorkCompletedLink({ taskId, url: u });
    } catch (e: any) {
      setLinks(snapshot);
      setErr(e?.message ?? "Failed to delete link.");
    }
  }

  async function onBulkReplace() {
    if (bulkBusy || busy) return;

    setErr("");
    const text = clean(bulk);
    if (!text) {
      setErr("Paste links first.");
      return;
    }

    setBulkBusy(true);
    try {
      const res = await setWorkCompletedLinksFromPaste({ taskId, rawText: text });
      const next = (res as any)?.work_completed_links ?? [];
      setLinks(Array.isArray(next) ? next : []);
      setBulk("");
    } catch (e: any) {
      setErr(e?.message ?? "Failed to save pasted links.");
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div className="field">

      {/* Bulk paste + replace */}
      <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
        <textarea
          className="input"
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          placeholder="Paste a bunch of links here (any format) and Save…"
          style={{ minHeight: 92, resize: "vertical" }}
          disabled={busy || bulkBusy}
        />

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button
            type="button"
            className="danger-btn"
            disabled={busy || bulkBusy}
            onClick={() => setBulk("")}
          >
            - Clear
          </button>
          <button
            type="button"
            className="upload-btn"
            disabled={busy || bulkBusy}
            onClick={onBulkReplace}
          >
            + Save
          </button>
        </div>
      </div>

      {err ? (
        <div className="muted" style={{ marginTop: 6, color: "var(--danger)" }}>
          {err}
        </div>
      ) : null}

      {/* Links dropdown */}
      {links.length > 0 && (
        <details className="work-links-details" style={{ marginTop: 10 }}>
          <summary className="work-links-summary">
            Saved links <span className="muted">({links.length})</span>
          </summary>

          <div className="work-links-wrap" style={{ marginTop: 10 }}>
            {links.map((u) => (
              <div key={u} className="work-link-row">
                <a className="work-link" href={u} target="_blank" rel="noreferrer">
                  {u}
                </a>

                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => onDelete(u)}
                  disabled={busy || bulkBusy}
                  aria-label="Delete link"
                >
                  <PmIcon name="delete" />
                </button>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
