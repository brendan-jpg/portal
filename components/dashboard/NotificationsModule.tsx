import * as React from "react";
import Link from "next/link";
import { getToolbarNotifications } from "@/lib/notifications/queries";

function formatTime(iso: string) {
  try {
    const date = new Date(iso);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  } catch {
    return iso;
  }
}

function getSeverityColor(severity: "info" | "success" | "warning" | "danger") {
  switch (severity) {
    case "success":
      return "#22c55e";
    case "warning":
      return "#f59e0b";
    case "danger":
      return "#ef4444";
    default:
      return "#6b7280";
  }
}

export default async function NotificationsModule() {
  const { items, unreadCount } = await getToolbarNotifications();

  return (
    <section className="module-card" data-entity="notification">
      <div className="module-card__top">
        <div className="module-card__title">Notifications</div>
        {unreadCount > 0 ? (
          <div className="module-card__badge">{unreadCount} new</div>
        ) : null}
      </div>

      <div className="module-card__body">
        {items.length === 0 ? (
          <p className="module-muted">You're all caught up.</p>
        ) : (
          <div className="notification-list">
            {items.slice(0, 5).map((n) => (
              <NotificationItem key={n.id} notification={n} />
            ))}
          </div>
        )}

        {items.length > 5 ? (
          <div className="module-divider" style={{ marginTop: 12 }} />
        ) : null}

        {items.length > 5 ? (
          <p className="module-muted" style={{ marginTop: 12, fontSize: "0.875rem" }}>
            + {items.length - 5} more notifications
          </p>
        ) : null}
      </div>
    </section>
  );
}

function NotificationItem({
  notification: n,
}: {
  notification: {
    id: string;
    title: string;
    body: string | null;
    url: string | null;
    severity: "info" | "success" | "warning" | "danger";
    created_at: string;
    read_at: string | null;
  };
}) {
  const isUnread = !n.read_at;
  const color = getSeverityColor(n.severity);

  const content = (
    <>
      <div
        className="notification-indicator"
        style={{
          backgroundColor: color,
          width: 8,
          height: 8,
          borderRadius: "50%",
          flexShrink: 0,
          opacity: isUnread ? 1 : 0.3,
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: "0.875rem",
            fontWeight: isUnread ? 600 : 400,
            marginBottom: 2,
          }}
        >
          {n.title}
        </div>
        {n.body ? (
          <div
            className="module-muted"
            style={{
              fontSize: "0.8125rem",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {n.body}
          </div>
        ) : null}
        <div
          className="module-muted"
          style={{
            fontSize: "0.75rem",
            marginTop: 4,
          }}
        >
          {formatTime(n.created_at)}
        </div>
      </div>
    </>
  );

  const itemStyle: React.CSSProperties = {
    display: "flex",
    gap: 10,
    padding: "10px 0",
    borderBottom: "1px solid #e5e7eb",
    textDecoration: "none",
    color: "inherit",
  };

  if (n.url) {
    return (
      <Link href={n.url} style={itemStyle}>
        {content}
      </Link>
    );
  }

  return <div style={itemStyle}>{content}</div>;
}