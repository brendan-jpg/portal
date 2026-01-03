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
  label: string | null;
  url: string;
  created_at: string;
};

function clean(v: string | null | undefined) {
  const s = (v ?? "").trim();
  return s.length ? s : null;
}

export default function TaskDeliverablesPanel({ taskId }: { taskId: string }) {
  const [items, setItems] = React.useState<Deliverable[]>([]);
  const [label, setLabel] = React.useState("");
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
        label: clean(label),
        url: u,
      })) as Deliverable;

      // optimistic add to top
      setItems((prev) => [created, ...prev]);
      setLabel("");
      setUrl("");
    } catch (e: any) {
      setErr(e?.message ?? "Failed to add link.");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id: string) {
    setErr("");
    const prev = items;
    setItems((p) => p.filter((x) => x.id !== id));

    try {
      await deleteTaskDeliverable(id);
    } catch (e: any) {
      setItems(prev); // revert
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
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Label (optional)"
          style={{ flex: "1 1 180px" }}
        />
        <input
          className="input"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://…"
          style={{ flex: "2 1 320px" }}
        />
        <button
          type="button"
          className="btn"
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

      {/* List */}
      <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
        {items.length ? (
          items.map((d) => (
            <div
              key={d.id}
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, lineHeight: 1.2 }}>
                  {clean(d.label) ?? "Link"}
                </div>
                <div className="muted" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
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
          ))
        ) : (
          <div className="muted">No links yet.</div>
        )}
      </div>
    </div>
  );
}
