"use client";

import * as React from "react";
import LeadEmailModal from "@/components/leads/LeadEmailModal";
import Icon from "@/components/ui/icons";
import { getLeadMessages, type LeadMessageRow, sendLeadEmail } from "@/lib/leads/actions";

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

export default function LeadsListClient({ leads }: Props) {
  const [emailLead, setEmailLead] = React.useState<LeadRow | null>(null);

  // inline thread state
  const [openLeadId, setOpenLeadId] = React.useState<string | null>(null);
  const [messagesByLead, setMessagesByLead] = React.useState<
    Record<string, LeadMessageRow[]>
  >({});
  const [loadingLeadId, setLoadingLeadId] = React.useState<string | null>(null);
  const [errorByLead, setErrorByLead] = React.useState<Record<string, string>>({});

  // quick reply state (only for the open lead)
  const [replyText, setReplyText] = React.useState("");
  const [replyError, setReplyError] = React.useState<string | null>(null);
  const [replyPending, startReply] = React.useTransition();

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
      setOpenLeadId(null);
      setReplyText("");
      setReplyError(null);
      return;
    }

    setOpenLeadId(leadId);
    setReplyText("");
    setReplyError(null);

    // fetch if not cached
    if (!messagesByLead[leadId]) {
      await fetchThread(leadId);
    }
  }

  function latestMessageIdForThread(msgs: LeadMessageRow[] | undefined) {
    if (!msgs || msgs.length === 0) return null;

    // msgs are ordered DESC by occurred_at in getLeadMessages()
    // choose the newest message as reply target (keeps threading correct)
    return msgs[0]?.id ?? null;
  }

  function bestSubjectForThread(l: LeadRow, msgs: LeadMessageRow[] | undefined) {
    // prefer latest message subject, fall back to convo summary, then something stable
    const s =
      msgs?.[0]?.subject ??
      l.convo?.last_message_preview ?? // not a subject, but keeps it non-empty
      null;

    // if last_message_preview is used, it'll be weird; better fallback:
    const fallback = `Re: ${leadDisplayName(l)}`;
    const out = safeReSubject(msgs?.[0]?.subject ?? null);
    return out !== "Re:" ? out : fallback;
  }

  function onSendQuickReply(l: LeadRow) {
    const leadId = l.id;
    const text = replyText.trim();
    if (isBlank(text)) return;

    const msgs = messagesByLead[leadId];
    const replyToMessageId = latestMessageIdForThread(msgs);

    // Use a reasonable subject:
    const subject =
      safeReSubject(msgs?.[0]?.subject ?? null) ||
      `Re: ${leadDisplayName(l)}`;

    setReplyError(null);

    startReply(async () => {
      try {
        await sendLeadEmail({
          lead_id: leadId,
          subject,
          text,
          reply_to_message_id: replyToMessageId,
        });

        setReplyText("");

        // refresh the thread so the outbound appears immediately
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

            return (
              <div key={l.id} className="pm-card pm-lead-card">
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
  {l.company_name ? (
    <span>{l.company_name}</span>
  ) : null}

  {l.company_name && l.phone ? <span className="pm-dot">•</span> : null}

  {l.phone ? (
    <span>{l.phone}</span>
  ) : null}

  {(l.company_name || l.phone) && l.email ? <span className="pm-dot">•</span> : null}

  <span>{l.email}</span>
</div>


                  <div className="pm-thread-toggle__wrap">
              <button
                 type="button"
                  className={`pm-thread-toggle ${isOpen ? "is-open" : ""}`}
                  onClick={() => toggleThread(l.id)}
                  aria-expanded={isOpen}
                  aria-label={isOpen ? "Hide thread" : "Show thread"}
                  title={isOpen ? "Hide thread" : "Show thread"}
                   >
                    <Icon name="plus" />
              </button>
              </div>
                  </div>

                  {/* PREVIEW */}
                  {l.convo?.last_message_preview ? (
                    <div className="pm-lead-card__preview">
                      {l.convo.last_message_preview}
                    </div>
                  ) : (
                    <div className="pm-lead-card__preview pm-muted">
                      No messages yet.
                    </div>
                  )}

                  {/* FOOT */}
                  <div className="pm-lead-card__foot">
                    <div className="pm-muted">
                      <span>
                        Last message:{" "}
                        {fmtDate(l.convo?.last_message_at ?? null) || "—"}
                      </span>
                      <span className="pm-dot">•</span>
                      <span>
                        Last contacted: {fmtDate(l.last_contacted_at) || "—"}
                      </span>
                      <span className="pm-dot">•</span>
                      <span>
                        Last inbound: {fmtDate(l.last_inbound_at) || "—"}
                      </span>
                    </div>

                    <button
                      className="pm-email-btn"
                      onClick={() => setEmailLead(l)}
                    >
                      Email
                    </button>
                  </div>

                  {/* INLINE THREAD */}
                  {isOpen ? (
                    <div className="pm-lead-thread">
                      {isLoading ? (
                        <div className="pm-muted">Loading messages…</div>
                      ) : err ? (
                        <div className="pm-error">{err}</div>
                      ) : !msgs || msgs.length === 0 ? (
                        <div className="pm-muted">No messages yet.</div>
                      ) : (
                        <div className="pm-lead-thread__list">
                          {msgs.map((m) => (
                            <div
                              key={m.id}
                              className={`pm-lead-msg ${
                                m.direction === "outbound"
                                  ? "is-outbound"
                                  : "is-inbound"
                              }`}
                            >
                              <div className="pm-lead-msg__meta pm-muted">
                                <span>{m.subject ?? "(no subject)"}</span>
                                <span className="pm-dot">•</span>
                                <span>{fmtDate(m.occurred_at ?? null) || "—"}</span>
                              </div>

                              <div className="pm-lead-msg__preview">
                                {m.preview ?? ""}
                              </div>
                            </div>
                          ))}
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
