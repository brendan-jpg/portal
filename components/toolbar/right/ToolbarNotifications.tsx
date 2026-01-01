"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export type ToolbarNotification = {
  id: string;
  title: string;
  body?: string | null;
  href?: string | null;
  createdAtLabel?: string | null;
  subtitle?: string | null;
  meta?: Array<{ label: string; value?: string | null }> | null;
  unread?: boolean;
};

type Props = {
  items: ToolbarNotification[];
  unreadCount?: number;
  onMarkAllRead?: () => Promise<void>;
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
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [isMarkingRead, setIsMarkingRead] = React.useState(false);

  const wrapRef = React.useRef<HTMLDivElement>(null);
  const btnRef = React.useRef<HTMLButtonElement>(null);

  const computedUnread = React.useMemo(
    () => items.reduce((acc, n) => acc + (n.unread ? 1 : 0), 0),
    [items]
  );

  const badgeRaw = unreadCount ?? computedUnread;
  const badge = isMarkingRead ? 0 : badgeRaw;

  // Mark read automatically when opening the panel
  React.useEffect(() => {
    if (!open) return;
    if (!onMarkAllRead) return;
    if (badgeRaw <= 0) return;
    if (isMarkingRead) return; // Prevent double-firing

    let cancelled = false;

    (async () => {
      setIsMarkingRead(true);

      try {
        await onMarkAllRead();
        
        if (!cancelled) {
          router.refresh(); // Re-fetch data from server
        }
      } catch (error) {
        console.error("[ToolbarNotifications] Failed to mark notifications as read:", error);
        
        // Revert optimistic update on error
        if (!cancelled) {
          setIsMarkingRead(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, onMarkAllRead, badgeRaw, router, isMarkingRead]);

  // Reset marking state when panel closes
  React.useEffect(() => {
    if (!open && isMarkingRead) {
      // Small delay to allow refresh to complete
      const timer = setTimeout(() => {
        setIsMarkingRead(false);
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [open, isMarkingRead]);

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
    <div className="toolbar-notifs" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className="toolbar-notifs__btn"
        aria-label="Notifications"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <BellIcon />
        {badge > 0 ? <span className="toolbar-notifs__badge">{badge}</span> : null}
      </button>

      <div className={`toolbar-notifs__panel ${open ? "is-open" : ""}`} role="menu">
        <div className="toolbar-notifs__head">
          <span className="toolbar-notifs__title">Notifications</span>

          <span className="toolbar-notifs__muted">
            {items.length ? `${items.length} total` : "None"}
            {unreadCount !== undefined && unreadCount > items.length
              ? ` • ${unreadCount - items.length} more`
              : null}
          </span>
        </div>

        <div className="toolbar-notifs__list">
          {items.length === 0 ? (
            <div className="toolbar-notifs__empty">You're all caught up.</div>
          ) : (
            items.slice(0, 12).map((n) => (
              <NotificationRow
                key={n.id}
                n={{
                  ...n,
                  unread: isMarkingRead ? false : n.unread,
                }}
                onPick={() => setOpen(false)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function NotificationRow({ n, onPick }: { n: ToolbarNotification; onPick: () => void }) {
  const content = (
    <>
      <div className="toolbar-notifs__rowTop">
        <span className="toolbar-notifs__rowTitle">{n.title}</span>
        {n.createdAtLabel ? (
          <span className="toolbar-notifs__rowTime">{n.createdAtLabel}</span>
        ) : null}
      </div>

      {n.subtitle ? (
        <div className="toolbar-notifs__rowBody">{n.subtitle}</div>
      ) : null}

      {n.meta?.length ? (
        <div className="toolbar-notifs__rowMeta">
          {n.meta.map((m, idx) => (
            <span key={`${m.label}-${idx}`} className="toolbar-notifs__pill">
              <span className="toolbar-notifs__pillLabel">{m.label}:</span>{" "}
              <span className="toolbar-notifs__pillValue">{m.value ?? "—"}</span>
            </span>
          ))}
        </div>
      ) : null}
    </>
  );

  const cls = `toolbar-notifs__row ${n.unread ? "is-unread" : ""}`;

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
    <svg className="toolbar-notifs__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 22a2.2 2.2 0 0 0 2.2-2.2h-4.4A2.2 2.2 0 0 0 12 22Zm7-6V11a7 7 0 1 0-14 0v5l-2 2v1h18v-1l-2-2Zm-2 .2H7V11a5 5 0 1 1 10 0v5.2Z"
      />
    </svg>
  );
}