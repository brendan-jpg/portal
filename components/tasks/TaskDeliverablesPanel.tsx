// components/tasks/TaskDeliverablesPanel.tsx
"use client";

import * as React from "react";
import {
  createTaskDeliverable,
  deleteTaskDeliverable,
  listTaskDeliverables,
} from "@/lib/tasks/deliverables/actions";

type Deliverable = {
  id: string;
  task_id: string;
  url: string;
  created_at: string;
};

function clean(v: string | null | undefined) {
  const s = (v ?? "").trim();
  return s.length ? s : null;
}

export default function TaskDeliverablesPanel({ taskId }: { taskId: string }) {
  const [items, setItems] = React.useState<Deliverable[]>([]);
  const [url, setUrl] = React.useState("");
  const [err, setErr] = React.useState<string>("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const rows = await listTaskDeliverables(taskId);
        if (mounted) setItems(rows as Deliverable[]);
      } catch (e: any) {
        if (mounted) setErr(e?.message ?? "Failed to load deliverables.");
      }
    })();

    return () => {
      mounted = false;
    };
  }, [taskId]);

  async function onAdd() {
    if (busy) return;

    setErr("");
    const u = clean(url);
    if (!u) {
      setErr("Paste a URL first.");
      return;
    }

    setBusy(true);
    try {
      const created = (await createTaskDeliverable({
        taskId,
        url: u,
      })) as Deliverable;

      setItems((prev) => [created, ...prev]);
      setUrl("");
    } catch (e: any) {
      setErr(e?.message ?? "Failed to add link.");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id: string) {
    setErr("");

    let snapshot: Deliverable[] = [];
    setItems((prev) => {
      snapshot = prev;
      return prev.filter((x) => x.id !== id);
    });

    try {
      await deleteTaskDeliverable(id);
    } catch (e: any) {
      setItems(snapshot);
      setErr(e?.message ?? "Failed to delete link.");
    }
  }

  return (
    <div className="field" style={{ marginTop: 12 }}>
      <div className="label">Work completed links</div>

      {/* Add row */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input
          className="input"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onAdd();
          }}
          placeholder="https://…"
          style={{ flex: "2 1 320px" }}
          disabled={busy}
        />
        <button
          type="button"
          className="upload-btn"
          disabled={busy}
          onClick={onAdd}
        >
          Add
        </button>
      </div>

      {err ? (
        <div className="muted" style={{ marginTop: 6, color: "var(--danger)" }}>
          {err}
        </div>
      ) : null}

      {/* List (render nothing if empty) */}
      {items.length > 0 && (
        <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
          {items.map((d) => (
            <div
              key={d.id}
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
              }}
            >
              <div style={{ minWidth: 0, flex: "1 1 320px" }}>
                <div
                  className="muted"
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  <a href={d.url} target="_blank" rel="noreferrer">
                    {d.url}
                  </a>
                </div>
              </div>

              <button
                type="button"
                className="btn btn--outline"
                onClick={() => onDelete(d.id)}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
