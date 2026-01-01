"use client";

import * as React from "react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  createTaskComment,
  listMentionUsers,
  listTaskComments,
  type MentionUser,
  type TaskComment,
} from "@/lib/tasks/comments/actions";

function fmtWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function highlightMentions(body: string) {
  const parts = body.split(/(@[\w.-]+)/g);
  return parts.map((p, i) =>
    /^@[\w.-]+$/.test(p) ? (
      <span key={i} className="mention">
        {p}
      </span>
    ) : (
      <React.Fragment key={i}>{p}</React.Fragment>
    )
  );
}

function getMentionQuery(text: string, cursor: number) {
  const before = text.slice(0, cursor);
  const at = before.lastIndexOf("@");
  if (at === -1) return null;

  const prev = at > 0 ? before[at - 1] : " ";
  if (prev && !/\s/.test(prev)) return null;

  const token = before.slice(at + 1);
  if (token.includes(" ") || token.includes("\n") || token.includes("\t"))
    return null;

  return { at, q: token.toLowerCase(), cursor };
}

function replaceMentionToken(
  text: string,
  at: number,
  cursor: number,
  handle: string
) {
  const before = text.slice(0, at);
  const after = text.slice(cursor);
  const insert = `@${handle} `;
  const next = before + insert + after;
  return { next, nextCursor: before.length + insert.length };
}

export default function TaskCommentsPanel({ taskId }: { taskId: string }) {
  const [open, setOpen] = React.useState(false);

  const [comments, setComments] = React.useState<TaskComment[]>([]);
  const [loadingComments, setLoadingComments] = React.useState(false);

  const [mentionUsers, setMentionUsers] = React.useState<MentionUser[]>([]);
  const [loadingUsers, setLoadingUsers] = React.useState(false);

  const [body, setBody] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  // mention mode state
  const [mentionOpen, setMentionOpen] = React.useState(false);
  const [mentionAt, setMentionAt] = React.useState<number | null>(null);
  const [mentionCursor, setMentionCursor] = React.useState<number | null>(null);
  const [mentionQ, setMentionQ] = React.useState("");

  const taRef = React.useRef<HTMLTextAreaElement | null>(null);

  async function refreshComments() {
    setLoadingComments(true);
    try {
      const rows = await listTaskComments(taskId);
      setComments(rows);
    } finally {
      setLoadingComments(false);
    }
  }

  async function ensureMentionUsers() {
    if (mentionUsers.length || loadingUsers) return;
    setLoadingUsers(true);
    try {
      const users = await listMentionUsers();
      setMentionUsers(users);
    } finally {
      setLoadingUsers(false);
    }
  }

  React.useEffect(() => {
    if (!open) return;
    refreshComments();
    ensureMentionUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function onBodyChange(next: string) {
    setBody(next);

    const ta = taRef.current;
    const cursor = ta?.selectionStart ?? next.length;

    const mq = getMentionQuery(next, cursor);
    if (mq) {
      setMentionOpen(true);
      setMentionAt(mq.at);
      setMentionCursor(mq.cursor);
      setMentionQ(mq.q);
      ensureMentionUsers();
    } else {
      setMentionOpen(false);
      setMentionAt(null);
      setMentionCursor(null);
      setMentionQ("");
    }
  }

  const mentionOptions = React.useMemo(() => {
    const q = mentionQ.trim().toLowerCase();

    const filtered = mentionUsers.filter((u) => {
      if (!q) return true;
      return (
        u.handle.toLowerCase().startsWith(q) ||
        (u.display_name ?? "").toLowerCase().includes(q)
      );
    });

    return filtered.slice(0, 25).map((u) => ({
      value: u.id,
      label: u.display_name
        ? `${u.display_name} (@${u.handle})`
        : `@${u.handle}`,
    }));
  }, [mentionUsers, mentionQ]);

  function applyMention(authUserId: string | null) {
    if (!authUserId) return;

    const user = mentionUsers.find((u) => u.id === authUserId);
    if (!user) return;

    const ta = taRef.current;
    const cursorNow = ta?.selectionStart ?? body.length;

    const at = mentionAt ?? getMentionQuery(body, cursorNow)?.at;
    const cursor =
      mentionCursor ?? getMentionQuery(body, cursorNow)?.cursor ?? cursorNow;

    if (at == null) return;

    const { next, nextCursor } = replaceMentionToken(
      body,
      at,
      cursor,
      user.handle
    );

    setBody(next);
    setMentionOpen(false);
    setMentionAt(null);
    setMentionCursor(null);
    setMentionQ("");

    requestAnimationFrame(() => {
      ta?.focus();
      ta?.setSelectionRange(nextCursor, nextCursor);
    });
  }

  async function submit() {
    const text = body.trim();
    if (!text) return;

    setSubmitting(true);
    try {
      await createTaskComment({ task_id: taskId, body: text });
      setBody("");
      setMentionOpen(false);
      setMentionAt(null);
      setMentionCursor(null);
      setMentionQ("");
      await refreshComments();
    } catch (e: any) {
      alert(e?.message ?? "Failed to add comment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="task-comments" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="task-comments__toggle"
        onClick={() => setOpen((v) => !v)}
      >
        <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
          <span style={{ opacity: 0.8 }}>💬</span>
          <span>Comments</span>
          <span className="muted">({comments.length})</span>
        </span>
        <span className="muted">{open ? "Hide" : "Show"}</span>
      </button>

      {open ? (
        <div className="task-comments__panel">
          {loadingComments ? (
            <div className="muted" style={{ marginBottom: 10 }}>
              Loading…
            </div>
          ) : comments.length ? (
            <div className="task-comments__list">
              {comments.map((c) => (
                <div key={c.id} className="task-comment">
                  <div className="task-comment__meta">
                    <strong>
                      {c.author?.display_name || c.author?.handle || "User"}
                    </strong>
                    <span className="muted" style={{ marginLeft: 8 }}>
                      {fmtWhen(c.created_at)}
                    </span>
                  </div>
                  <div className="task-comment__body">
                    {highlightMentions(c.body)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="muted" style={{ marginBottom: 10 }}>
              No comments yet.
            </div>
          )}

          <div className="field task-comments__composer">
            <textarea
              ref={taRef}
              className="input"
              rows={3}
              placeholder="Add a comment… Use @handle"
              value={body}
              onChange={(e) => onBodyChange(e.target.value)}
              onKeyDown={(e) => {
if (mentionOpen && e.key === "Enter" && !e.shiftKey) {
  // only block Enter when textarea has focus; if search input has focus,
  // SearchableSelect should handle Enter selection.
  if (document.activeElement === taRef.current) e.preventDefault();
}


                if (e.key === "Escape" && mentionOpen) {
                  setMentionOpen(false);
                  return;
                }

                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  submit();
                }
              }}
            />

            {mentionOpen ? (
              <div
                className="mention-overlay"
                onMouseDown={(e) => {
                  // keep textarea focus stable
                  e.preventDefault();
                }}
              >
                <SearchableSelect
                  value={null}
                  options={mentionOptions}
                  placeholder={loadingUsers ? "Loading…" : "Pick a user…"}
                  onChange={applyMention}
                  allowNull={true}
                  ariaLabel="Mention user"
                  disabled={loadingUsers}
                  searchable={true}
                  searchPlaceholder="Search people…"
                  forceOpen={true} // ✅ already open
                  hideTrigger={true} // ✅ no trigger, menu only
                  initialQuery={mentionQ} // ✅ prefill with what they typed after @
                />
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="create-btn btn--wide"
            style={{ marginTop: 10 }}
            disabled={submitting || !body.trim()}
            onClick={submit}
          >
            {submitting ? "Adding…" : "Add comment"}
          </button>

          <div className="muted" style={{ marginTop: 6, fontSize: 12 }}>
            Tip: <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Enter</kbd> to submit.
          </div>
        </div>
      ) : null}
    </div>
  );
}
