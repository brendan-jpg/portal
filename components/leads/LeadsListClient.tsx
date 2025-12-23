// components/leads/LeadsListClient.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import LeadEmailModal from "@/components/leads/LeadEmailModal";
import Icon from "@/components/ui/icons";
import {
  getLeadMessages,
  type LeadMessageRow,
  sendLeadEmail,
} from "@/lib/leads/actions";
import { useOutsideClick } from "@/components/shared/useOutsideClick";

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

function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function safeReSubject(raw: string | null | undefined) {
  const s = String(raw ?? "").trim();
  if (!s) return "Re:";
  return /^re:\s*/i.test(s) ? s : `Re: ${s}`;
}

function directionLabel(d: string | null | undefined) {
  const v = String(d ?? "").toLowerCase();
  if (v === "outbound") return "Sent";
  if (v === "inbound") return "Received";
  return "Message";
}

export default function LeadsListClient({ leads }: Props) {
  const [emailLead, setEmailLead] = React.useState<LeadRow | null>(null);

  // thread state
  const [openLeadId, setOpenLeadId] = React.useState<string | null>(null);
  const [messagesByLead, setMessagesByLead] = React.useState<
    Record<string, LeadMessageRow[]>
  >({});
  const [loadingLeadId, setLoadingLeadId] = React.useState<string | null>(null);
  const [errorByLead, setErrorByLead] = React.useState<Record<string, string>>(
    {}
  );

  // quick reply state (only for the open lead)
  const [replyText, setReplyText] = React.useState("");
  const [replyError, setReplyError] = React.useState<string | null>(null);
  const [replyPending, startReply] = React.useTransition();

  // outside-click close (only applies to the currently-open card)
  const openCardRef = React.useRef<HTMLDivElement | null>(null);

  const closeOpenThread = React.useCallback(() => {
    if (!openLeadId) return;
    setOpenLeadId(null);
    setReplyText("");
    setReplyError(null);
  }, [openLeadId]);

  useOutsideClick(openCardRef, () => {
    if (!openLeadId) return;
    closeOpenThread();
  });

  async function fetchThread(leadId: string) {
    setLoadingLeadId(leadId);
    setErrorByLead((m) => ({ ...m, [leadId]: "" }));

    try {
      const msgs = await getLeadMessages({ lead_id: leadId, limit: 50 });
      setMessagesByLead((m) => ({ ...m, [leadId]: msgs }));
      return msgs;
    } catch (e: any) {
      setErrorByLead((m) => ({
        ...m,
        [leadId]: e?.message ?? "Failed to load messages.",
      }));
      return null;
    } finally {
      setLoadingLeadId(null);
    }
  }

  async function toggleThread(leadId: string) {
    if (openLeadId === leadId) {
      closeOpenThread();
      return;
    }

    setOpenLeadId(leadId);
    setReplyText("");
    setReplyError(null);

    if (!messagesByLead[leadId]) {
      await fetchThread(leadId);
    }
  }

  function newestMessageRow(msgs: LeadMessageRow[] | undefined) {
    if (!msgs || msgs.length === 0) return null;
    // getLeadMessages returns DESC by occurred_at
    return msgs[0] ?? null;
  }

  function onSendQuickReply(l: LeadRow) {
    const leadId = l.id;
    const text = replyText.trim();
    if (isBlank(text)) return;

    const msgs = messagesByLead[leadId];
    const newest = newestMessageRow(msgs);

    const subject =
      safeReSubject(newest?.subject ?? null) || `Re: ${leadDisplayName(l)}`;

    setReplyError(null);

    startReply(async () => {
      try {
        await sendLeadEmail({
          lead_id: leadId,
          subject,
          text,
          // ✅ reply to most recent message if available
          reply_to_message_id: newest?.id ?? null,
        });

        setReplyText("");
        await fetchThread(leadId);
      } catch (e: any) {
        setReplyError(e?.message ?? "Failed to send.");
      }
    });
  }

  const isThreadOpen = (leadId: string) => openLeadId === leadId;

  return (
    <>
      <div className="pm-card-grid">
        {leads.length === 0 ? (
          <div className="pm-empty">
            <div className="pm-empty__title">No leads found</div>
            <div className="pm-muted">Try a different search or filter.</div>
          </div>
        ) : (
          leads.map((l) => {
            const isOpen = isThreadOpen(l.id);
            const isLoading = loadingLeadId === l.id;
            const msgs = messagesByLead[l.id];
            const err = errorByLead[l.id];

            const newest = newestMessageRow(msgs);
            const newestLabel = newest
              ? `${directionLabel(newest.direction)} • ${fmtDate(
                  newest.occurred_at ?? null
                )}`
              : "—";

            return (
              <div
                key={l.id}
                className={`pm-lead-card ${isOpen ? "is-open" : ""}`}
                ref={isOpen ? openCardRef : null}
              >
                <div className="pm-lead-card__main">
                  {/* TOP */}
                  <div className="pm-lead-card__top">
                    <div className="pm-lead-card__tittle__wrap">
                      <span className={`pm-pill pm-pill--${String(l.status)}`}>
                        {String(l.status)}
                      </span>

                      <span className="pm-lead-card__name">
                        {leadDisplayName(l)}
                      </span>
                    </div>

                    <div className="pm-lead-card__meta">
                      {l.company_name ? <span>{l.company_name}</span> : null}

                      {l.company_name && l.phone ? (
                        <span className="pm-dot">•</span>
                      ) : null}

                      {l.phone ? <span>{l.phone}</span> : null}

                      {(l.company_name || l.phone) && l.email ? (
                        <span className="pm-dot">•</span>
                      ) : null}

                      <span>{l.email}</span>
                    </div>

                    <div className="pm-thread-toggle__wrap">
                      <Link
                        href={`/deals?convert_lead=${l.id}`}
                        className="pm-link--convert"
                        title="Convert lead to deal"
                      >
                        Convert
                      </Link>

                      <button
                        className="pm-email-btn"
                        onClick={() => setEmailLead(l)}
                      >
                        Email
                      </button>

                      <button
                        type="button"
                        className={`pm-thread-toggle ${
                          isOpen ? "is-open" : ""
                        }`}
                        onClick={() => toggleThread(l.id)}
                        aria-expanded={isOpen}
                        aria-label={isOpen ? "Hide thread" : "Show thread"}
                        title={isOpen ? "Hide thread" : "Show thread"}
                      >
                        <Icon name="caret" />
                      </button>
                    </div>
                  </div>

                  {/* FOOT */}
                  <div className="pm-lead-card__foot">
                    <div className="pm-muted">
                      <span>
                        Thread:{" "}
                        {fmtDate(l.convo?.last_message_at ?? null) || "—"}
                      </span>
                      <span className="pm-dot">•</span>
                      <span>Latest: {newestLabel}</span>
                      <span className="pm-dot">•</span>
                      <span>
                        Last contacted: {fmtDate(l.last_contacted_at) || "—"}
                      </span>
                      <span className="pm-dot">•</span>
                      <span>
                        Last inbound: {fmtDate(l.last_inbound_at) || "—"}
                      </span>
                    </div>
                  </div>

                  {/* INLINE THREAD */}
                  {isOpen ? (
                    <div className="pm-lead-thread">
                      {/* Header */}
                      <div className="pm-lead-thread__header">
                        <div>
                          <div className="pm-lead-thread__title">Thread</div>
                          <div className="pm-muted">
                            {msgs?.length ? `${msgs.length} messages` : "—"}
                          </div>
                        </div>

                        <div className="pm-lead-thread__actions">
                          <button
                            type="button"
                            className="pm-btn pm-btn--ghost"
                            onClick={() => fetchThread(l.id)}
                            disabled={isLoading}
                            title="Refresh"
                          >
                            {isLoading ? "Refreshing…" : "Refresh"}
                          </button>

                          <button
                            type="button"
                            className="pm-btn pm-btn--ghost"
                            onClick={closeOpenThread}
                            title="Close thread"
                          >
                            Close
                          </button>
                        </div>
                      </div>

                      {/* Body */}
                      {isLoading ? (
                        <div className="pm-muted">Loading messages…</div>
                      ) : err ? (
                        <div className="pm-error">{err}</div>
                      ) : !msgs || msgs.length === 0 ? (
                        <div className="pm-muted">No messages yet.</div>
                      ) : (
                        <div className="pm-lead-thread__list">
                          {msgs.map((m) => {
                            const dir =
                              m.direction === "outbound"
                                ? "is-outbound"
                                : "is-inbound";

                            const title =
                              m.direction === "outbound"
                                ? `To: ${m.to_email ?? "—"}`
                                : `From: ${m.from_email ?? "—"}`;

                            return (
                              <div key={m.id} className={`pm-lead-msg ${dir}`}>
                                <div className="pm-lead-msg__meta pm-muted">
                                  <span className="pm-lead-msg__dir">
                                    {directionLabel(m.direction)}
                                  </span>
                                  <span className="pm-dot">•</span>
                                  <span className="pm-lead-msg__who">
                                    {title}
                                  </span>
                                  <span className="pm-dot">•</span>
                                  <span className="pm-lead-msg__time">
                                    {fmtDate(m.occurred_at ?? null) || "—"}
                                  </span>
                                </div>

                                <div className="pm-lead-msg__subject">
                                  {m.subject ?? "(no subject)"}
                                </div>

                                <div className="pm-lead-msg__preview">
                                  {m.preview ?? ""}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* QUICK REPLY */}
                      <div className="pm-lead-reply">
                        <label className="pm-label">Quick reply</label>
                        <textarea
                          className="pm-textarea"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write a quick reply…"
                          rows={5}
                        />

                        {replyError ? (
                          <div className="pm-error" style={{ marginTop: 10 }}>
                            {replyError}
                          </div>
                        ) : null}

                        <div className="pm-lead-reply__actions">
                          <button
                            className="pm-email-btn"
                            onClick={() => onSendQuickReply(l)}
                            disabled={replyPending || isBlank(replyText)}
                          >
                            {replyPending ? "Sending…" : "Send"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>

      <LeadEmailModal
        open={!!emailLead}
        lead={emailLead}
        onClose={() => setEmailLead(null)}
      />
    </>
  );
}
