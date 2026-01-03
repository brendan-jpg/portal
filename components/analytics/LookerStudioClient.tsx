// components/analytics/LookerStudioClient.tsx
"use client";

import * as React from "react";

type Props = {
  /** The Looker Studio report URL stored on companies.looker_studio_link */
  lookerStudioLink?: string | null;

  /** Optional accessible title for the iframe */
  title?: string;

  /** Optional fixed height (px). If omitted, uses responsive 16:9-ish box */
  height?: number;

  /** Optional className for the outer wrapper */
  className?: string;
};

function normalizeLookerUrl(raw: string) {
  const s = raw.trim();
  if (!s) return null;

  // If they pasted without protocol, try to fix it.
  const withProto = s.startsWith("http://") || s.startsWith("https://") ? s : `https://${s}`;

  try {
    const u = new URL(withProto);

    // Looker Studio typically lives on lookerstudio.google.com
    // (We allow anything valid, but you can tighten this to only that host.)
    return u.toString();
  } catch {
    return null;
  }
}

export default function LookerStudioClient({
  lookerStudioLink,
  title = "Looker Studio report",
  height,
  className,
}: Props) {
  const src = React.useMemo(
    () => (lookerStudioLink ? normalizeLookerUrl(lookerStudioLink) : null),
    [lookerStudioLink]
  );

  if (!lookerStudioLink || !lookerStudioLink.trim()) {
    return <div className="muted">No Looker Studio link on this company yet.</div>;
  }

  if (!src) {
    return (
      <div className="muted">
        Looker Studio link is invalid. Please save a full URL (example:
        {" "}
        <span style={{ whiteSpace: "nowrap" }}>https://lookerstudio.google.com/...</span>)
      </div>
    );
  }

  // Responsive box by default; fixed-height option when you want it.
  if (!height) {
    return (
      <div className={className} style={{ width: "100%" }}>
        <div
          style={{
            position: "relative",
            width: "100%",
            paddingTop: "56.25%", // 16:9
            overflow: "hidden",
            borderRadius: "var(--radius, 12px)",
            background: "var(--surface-2, rgba(255,255,255,0.03))",
            border: "1px solid var(--border, rgba(255,255,255,0.12))",
          }}
        >
          <iframe
            title={title}
            src={src}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              border: 0,
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={className} style={{ width: "100%" }}>
      <iframe
        title={title}
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        style={{
          width: "100%",
          height,
          borderRadius: "var(--radius, 12px)",
          background: "var(--surface-2, rgba(255,255,255,0.03))",
          border: "1px solid var(--border, rgba(255,255,255,0.12))",
        }}
      />
    </div>
  );
}
