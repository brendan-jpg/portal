// components/leads/LeadsListClient.tsx
"use client";

import * as React from "react";
import LeadEmailModal from "@/components/leads/LeadEmailModal";

type LeadRow = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  status: string;
  owner_user_id: string | null;
  last_contacted_at: string | null;
  last_inbound_at: string | null;
  created_at: string;
  updated_at: string;
  convo?: {
    id: string;
    last_message_at: string | null;
    last_message_preview: string | null;
  } | null;
};

type Props = {
  leads: LeadRow[];
};

function leadDisplayName(l: LeadRow) {
  const n = `${l.first_name ?? ""} ${l.last_name ?? ""}`.trim();
  if (n) return n;
  if (l.company_name) return l.company_name;
  return l.email;
}

function fmtDate(v: string | null) {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
}

export default function LeadsListClient({ leads }: Props) {
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState<"all" | string>("all");

  const [emailLead, setEmailLead] = React.useState<LeadRow | null>(null);

  const filtered = React.useMemo(() => {
    const qq = q.trim().toLowerCase();
    return leads.filter((l) => {
      if (status !== "all" && String(l.status) !== status) return false;
      if (!qq) return true;

      const hay = [
        l.email,
        l.first_name ?? "",
        l.last_name ?? "",
        l.company_name ?? "",
        l.phone ?? "",
        l.convo?.last_message_preview ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return hay.includes(qq);
    });
  }, [leads, q, status]);

  const statusOptions = React.useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => set.add(String(l.status ?? "")));
    return ["all", ...Array.from(set).filter(Boolean)];
  }, [leads]);

  return (
    <>
      <div className="pm-card">
        <div className="pm-toolbar">
          <div className="pm-toolbar__left">
            <div className="pm-input-wrap">
              <input
                className="pm-input"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search leads…"
              />
            </div>

            <div className="pm-input-wrap">
              <select
                className="pm-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>
                    {s === "all" ? "All statuses" : s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pm-toolbar__right">
            <div className="pm-muted">{filtered.length} leads</div>
          </div>
        </div>

        <div className="pm-list">
          {filtered.length === 0 ? (
            <div className="pm-empty">
              <div className="pm-empty__title">No leads found</div>
              <div className="pm-muted">
                Try a different search or status filter.
              </div>
            </div>
          ) : (
            filtered.map((l) => (
              <div key={l.id} className="pm-list-row pm-lead-row">
                <div className="pm-lead-row__main">
                  <div className="pm-lead-row__top">
                    <div className="pm-lead-row__name">{leadDisplayName(l)}</div>
                    <span className={`pm-pill pm-pill--${String(l.status)}`}>
                      {String(l.status)}
                    </span>
                  </div>

                  <div className="pm-lead-row__meta">
                    <span className="pm-muted">{l.email}</span>
                    {l.phone ? <span className="pm-dot">•</span> : null}
                    {l.phone ? <span className="pm-muted">{l.phone}</span> : null}
                    {l.company_name ? <span className="pm-dot">•</span> : null}
                    {l.company_name ? (
                      <span className="pm-muted">{l.company_name}</span>
                    ) : null}
                  </div>

                  {l.convo?.last_message_preview ? (
                    <div className="pm-lead-row__preview">
                      {l.convo.last_message_preview}
                    </div>
                  ) : (
                    <div className="pm-lead-row__preview pm-muted">
                      No messages yet.
                    </div>
                  )}

                  <div className="pm-lead-row__foot pm-muted">
                    <span>
                      Last message:{" "}
                      {fmtDate(l.convo?.last_message_at ?? null) || "—"}
                    </span>
                    <span className="pm-dot">•</span>
                    <span>
                      Last contacted: {fmtDate(l.last_contacted_at) || "—"}
                    </span>
                    <span className="pm-dot">•</span>
                    <span>Last inbound: {fmtDate(l.last_inbound_at) || "—"}</span>
                  </div>
                </div>

                <div className="pm-lead-row__actions">
                  <button
                    className="pm-btn pm-btn--primary"
                    onClick={() => setEmailLead(l)}
                  >
                    Email
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <LeadEmailModal
        open={!!emailLead}
        lead={emailLead}
        onClose={() => setEmailLead(null)}
      />
    </>
  );
}
