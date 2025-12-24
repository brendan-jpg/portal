"use client";

import * as React from "react";
import Link from "next/link";

export type ToolbarNotification = {
  id: string;
  title: string;
  body?: string | null;
  href?: string | null;
  createdAtLabel?: string | null; // e.g. "2m", "Today", "Dec 22"
  unread?: boolean;
};

type Props = {
  items: ToolbarNotification[];
  unreadCount?: number; // optional override; otherwise computed from items
  onMarkAllRead?: () => void;
};

function useOnClickOutside<T extends HTMLElement>(
  refs: Array<React.RefObject<T | null>>,
  handler: () => void,
  enabled: boolean
) {
  React.useEffect(() => {
    if (!enabled) return;

    function onDown(e: MouseEvent | TouchEvent) {
      const target = e.target as Node | null;
      if (!target) return;

      for (const r of refs) {
        const el = r.current;
        if (el && el.contains(target)) return;
      }

      handler();
    }

    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });

    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [refs, handler, enabled]);
}

export function ToolbarNotifications({ items, unreadCount, onMarkAllRead }: Props) {
  const [open, setOpen] = React.useState(false);
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const btnRef = React.useRef<HTMLButtonElement>(null);

  const computedUnread = React.useMemo(
    () => items.reduce((acc, n) => acc + (n.unread ? 1 : 0), 0),
    [items]
  );
  const badge = unreadCount ?? computedUnread;

  useOnClickOutside([wrapRef], () => setOpen(false), open);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!open) return;
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="pm-toolbar-notifs" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className="pm-toolbar-notifs__btn"
        aria-label="Notifications"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <BellIcon />
        {badge > 0 ? <span className="pm-toolbar-notifs__badge">{badge}</span> : null}
      </button>

      <div className={`pm-toolbar-notifs__panel ${open ? "is-open" : ""}`} role="menu">
        <div className="pm-toolbar-notifs__head">
          <span className="pm-toolbar-notifs__title">Notifications</span>

          {onMarkAllRead ? (
            <button
              type="button"
              className="pm-toolbar-notifs__action"
              onClick={() => onMarkAllRead()}
            >
              Mark all read
            </button>
          ) : (
            <span className="pm-toolbar-notifs__muted">
              {items.length ? `${items.length} total` : "None"}
            </span>
          )}
        </div>

        <div className="pm-toolbar-notifs__list">
          {items.length === 0 ? (
            <div className="pm-toolbar-notifs__empty">You’re all caught up.</div>
          ) : (
            items.slice(0, 12).map((n) => (
              <NotificationRow key={n.id} n={n} onPick={() => setOpen(false)} />
            ))
          )}
        </div>

        <div className="pm-toolbar-notifs__foot">
          <Link
            className="pm-toolbar-notifs__viewall"
            href="/notifications"
            onClick={() => setOpen(false)}
          >
            View all
          </Link>
        </div>
      </div>
    </div>
  );
}

function NotificationRow({ n, onPick }: { n: ToolbarNotification; onPick: () => void }) {
  const content = (
    <>
      <div className="pm-toolbar-notifs__rowTop">
        <span className="pm-toolbar-notifs__rowTitle">{n.title}</span>
        {n.createdAtLabel ? (
          <span className="pm-toolbar-notifs__rowTime">{n.createdAtLabel}</span>
        ) : null}
      </div>

      {n.body ? <div className="pm-toolbar-notifs__rowBody">{n.body}</div> : null}
    </>
  );

  const cls = `pm-toolbar-notifs__row ${n.unread ? "is-unread" : ""}`;

  return n.href ? (
    <Link className={cls} href={n.href} role="menuitem" onClick={onPick}>
      {content}
    </Link>
  ) : (
    <button className={cls} type="button" role="menuitem" onClick={onPick}>
      {content}
    </button>
  );
}

function BellIcon() {
  return (
    <svg
      className="pm-toolbar-notifs__icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M12 22a2.2 2.2 0 0 0 2.2-2.2h-4.4A2.2 2.2 0 0 0 12 22Zm7-6V11a7 7 0 1 0-14 0v5l-2 2v1h18v-1l-2-2Zm-2 .2H7V11a5 5 0 1 1 10 0v5.2Z"
      />
    </svg>
  );
}
