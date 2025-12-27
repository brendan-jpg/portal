// components/leads/LeadsListClient.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import LeadEmailModal from "@/components/leads/LeadEmailModal";
import Icon from "@/components/ui/icons";
import Select, { type SelectOption } from "@/components/ui/Select";
import {
  getLeadMessages,
  type LeadMessageRow,
  sendLeadEmail,
  updateLeadOwner,
} from "@/lib/leads/actions";
import { useOutsideClick } from "@/components/shared/useOutsideClick";

type LeadRow = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  website: string | null;
  status: string;
  owner_user_id: string | null;
  notes: string | null;
  last_contacted_at: string | null;
  last_inbound_at: string | null;
  created_at: string;
  convo?: {
    id: string;
    last_message_at: string | null;
    last_message_preview: string | null;
  } | null;
};

type Option = { id: string; label: string };

type Props = {
  leads: LeadRow[];
  ownerOptions: Option[];
  onEmailLead?: (lead: LeadRow) => void;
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
  if (v === "outbound") return "Outbound";
  if (v === "inbound") return "Inbound";
  return "Message";
}

function cleanText(v: string | null | undefined) {
  const s = String(v ?? "").trim();
  return s.length ? s : "";
}

export default function LeadsListClient({ leads, ownerOptions, onEmailLead }: Props) {
  const [emailLead, setEmailLead] = React.useState<LeadRow | null>(null);

  const [openLeadId, setOpenLeadId] = React.useState<string | null>(null);
  const [messagesByLead, setMessagesByLead] = React.useState<
    Record<string, LeadMessageRow[]>
  >({});
  const [loadingLeadId, setLoadingLeadId] = React.useState<string | null>(null);
  const [errorByLead, setErrorByLead] = React.useState<Record<string, string>>(
    {}
  );

  const [replyText, setReplyText] = React.useState("");
  const [replyError, setReplyError] = React.useState<string | null>(null);
  const [replyPending, startReply] = React.useTransition();

  // owner update state
  const [ownerSavingByLead, setOwnerSavingByLead] = React.useState<Record<string, boolean>>(
    {}
  );
  const [ownerErrByLead, setOwnerErrByLead] = React.useState<Record<string, string>>(
    {}
  );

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
    return msgs[0] ?? null; // DESC by occurred_at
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

  function handleEmailClick(l: LeadRow) {
    if (onEmailLead) onEmailLead(l);
    else setEmailLead(l);
  }

  const ownerSelectOptions: SelectOption[] = React.useMemo(() => {
    // Don't include "Unassigned" - Select's allowNull handles null/placeholder
    return ownerOptions
      .filter((o) => o?.id)
      .map((o) => ({ value: o.id, label: o.label }));
  }, [ownerOptions]);

  async function onOwnerChange(leadId: string, next: string | null) {
    setOwnerErrByLead((m) => ({ ...m, [leadId]: "" }));
    setOwnerSavingByLead((m) => ({ ...m, [leadId]: true }));
    try {
      // next is already null when "Unassigned" is selected from placeholder
      await updateLeadOwner({ lead_id: leadId, owner_user_id: next });
    } catch (e: any) {
      setOwnerErrByLead((m) => ({
        ...m,
        [leadId]: e?.message ?? "Failed to update owner.",
      }));
    } finally {
      setOwnerSavingByLead((m) => ({ ...m, [leadId]: false }));
    }
  }

  return (
    <>
      <div className="card-grid">
        {leads.length === 0 ? (
          <div className="empty">
            <div className="empty__title">No leads found</div>
            <div className="muted">Try a different search or filter.</div>
          </div>
        ) : (
          leads.map((l) => {
            const isOpen = isThreadOpen(l.id);
            const isLoading = loadingLeadId === l.id;
            const msgs = messagesByLead[l.id];
            const err = errorByLead[l.id];

            const companyLine = cleanText(l.company_name);

            const ownerValue =
              l.owner_user_id == null ? "unassigned" : l.owner_user_id;

            const ownerSaving = !!ownerSavingByLead[l.id];
            const ownerErr = ownerErrByLead[l.id];

            return (
              <div
                key={l.id}
                className={`lead-card ${isOpen ? "is-open" : ""}`}
                ref={isOpen ? openCardRef : null}
              >
                <div
                  className="lead-card__main"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* TOP */}
                  <div className="lead-card__top">
                    <div className="lead-card__titleWrap">
                      <span className={`pill pill--${String(l.status)}`}>
                        {String(l.status)}
                      </span>

                      <span className="lead-card__name">{leadDisplayName(l)}</span>

                      {companyLine ? (
                        <span className="lead-card__company">{companyLine}</span>
                      ) : null}
                    </div>

                    <div className="thread-toggle__wrap">
                      <Link
                        href={`/deals?convert_lead=${l.id}`}
                        className="link--convert"
                        title="Convert lead to deal"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Convert
                      </Link>

                      <button
                        className="email-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEmailClick(l);
                        }}
                      >
                        Email
                      </button>

                      {/* (don't restyle — you already have it) */}
                      <button
                        type="button"
                        className={`caret-btn ${isOpen ? "is-open" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleThread(l.id);
                        }}
                        aria-expanded={isOpen}
                        aria-label={isOpen ? "Hide thread" : "Show thread"}
                        title={isOpen ? "Hide thread" : "Show thread"}
                      >
                        <Icon name="caret" />
                      </button>
                    </div>
                  </div>

                  {/* DROPDOWN (DETAILS + THREAD) */}
                  {isOpen ? (
                    <div className="lead-thread">
                      {/* DETAILS */}
                      <div className="lead-details">
                        <div className="lead-details__grid">
                          <div className="lead-details__item">
                            <div className="muted">Email</div>
                            <div>{l.email}</div>
                          </div>

                          {/* ✅ Owner select */}
                          <div className="lead-details__item">
                            <div className="muted">Owner</div>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <Select
                                value={ownerValue}
                                options={ownerSelectOptions}
                                placeholder="Unassigned"
                                onChange={(next) => onOwnerChange(l.id, next)}
                                className={ownerSaving ? "is-loading" : undefined}
                                ariaLabel="Lead owner"
                              />
                              {ownerSaving ? <span className="muted">Saving…</span> : null}
                            </div>
                            {ownerErr ? (
                              <div className="error" style={{ marginTop: 8 }}>
                                {ownerErr}
                              </div>
                            ) : null}
                          </div>

                          {cleanText(l.phone) ? (
                            <div className="lead-details__item">
                              <div className="muted">Phone</div>
                              <div>{cleanText(l.phone)}</div>
                            </div>
                          ) : null}

                          {cleanText(l.website) ? (
                            <div className="lead-details__item">
                              <div className="muted">Website</div>
                              <div>{cleanText(l.website)}</div>
                            </div>
                          ) : null}

                          <div className="lead-details__item">
                            <div className="muted">Last outbound</div>
                            <div>{fmtDate(l.last_contacted_at) || "—"}</div>
                          </div>

                          <div className="lead-details__item">
                            <div className="muted">Last inbound</div>
                            <div>{fmtDate(l.last_inbound_at) || "—"}</div>
                          </div>

                          <div className="lead-details__item">
                            <div className="muted">Created</div>
                            <div>{fmtDate(l.created_at) || "—"}</div>
                          </div>
                        </div>

                        {cleanText(l.notes) ? (
                          <div className="lead-details__notes">
                            <div className="muted">Notes</div>
                            <div className="lead-details__notesText">
                              {cleanText(l.notes)}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      {/* THREAD HEADER */}
                      <div className="lead-thread__header">
                        <div>
                          <div className="muted">
                            {msgs?.length ? `${msgs.length} messages` : "—"}
                          </div>
                        </div>
                      </div>

                      {/* THREAD BODY */}
                      {isLoading ? (
                        <div className="muted">Loading messages…</div>
                      ) : err ? (
                        <div className="error">{err}</div>
                      ) : !msgs || msgs.length === 0 ? (
                        <div className="muted">No messages yet.</div>
                      ) : (
                        <div className="lead-thread__list">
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
                              <div key={m.id} className={`lead-msg ${dir}`}>
                                <div className="lead-msg__meta">
                                  <span className="lead-msg__dir">
                                    {directionLabel(m.direction)}
                                  </span>
                                  <span className="lead-msg__who">{title}</span>
                                  <span className="dot">•</span>
                                  <span className="lead-msg__time">
                                    {fmtDate(m.occurred_at ?? null) || "—"}
                                  </span>
                                </div>

                                <div className="lead-msg__subject">
                                  {m.subject ?? "(no subject)"}
                                </div>

                                <div className="lead-msg__preview">
                                  {m.preview ?? ""}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* QUICK REPLY */}
                      <div className="lead-reply">
                        <textarea
                          className="text-lightarea"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write a quick reply…"
                          rows={5}
                        />

                        {replyError ? (
                          <div className="error" style={{ marginTop: 10 }}>
                            {replyError}
                          </div>
                        ) : null}

                        <div className="lead-reply__actions">
                          <button
                            className="email-btn"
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