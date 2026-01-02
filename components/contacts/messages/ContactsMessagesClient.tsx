// components/contacts/messages/ContactsMessagesClient.tsx
"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import { useOutsideClick } from "@/components/shared/useOutsideClick";

import type { Contact } from "@/lib/contacts/types";
import {
  getContactMessages,
  type ContactMessageRow,
  sendContactEmail,
} from "@/lib/contacts/messages/actions";

type Props = {
  contact: Contact;
  initialMessages?: ContactMessageRow[];
};

function contactDisplayName(c: Contact) {
  const n = `${c.first_name ?? ""} ${c.last_name ?? ""}`.trim();
  return n || c.email || "Contact";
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

export default function ContactsMessagesClient({ contact, initialMessages }: Props) {
  const contactId = contact.id;

  const [isOpen, setIsOpen] = React.useState(false);

  const [messages, setMessages] = React.useState<ContactMessageRow[] | null>(
    initialMessages ?? null
  );
  const [isLoading, setIsLoading] = React.useState(false);
  const [loadErr, setLoadErr] = React.useState<string>("");

  const [replyText, setReplyText] = React.useState("");
  const [replyError, setReplyError] = React.useState<string | null>(null);
  const [replyPending, startReply] = React.useTransition();

  const openCardRef = React.useRef<HTMLDivElement | null>(null);

  const closeThread = React.useCallback(() => {
    setIsOpen(false);
    setReplyText("");
    setReplyError(null);
  }, []);

  useOutsideClick(openCardRef, () => {
    if (!isOpen) return;
    closeThread();
  });

  async function fetchThread() {
    setIsLoading(true);
    setLoadErr("");
    try {
      const msgs = await getContactMessages({ contact_id: contactId, limit: 50 });
      setMessages(msgs);
      return msgs;
    } catch (e: any) {
      setLoadErr(e?.message ?? "Failed to load messages.");
      return null;
    } finally {
      setIsLoading(false);
    }
  }

  async function toggleThread() {
    if (isOpen) {
      closeThread();
      return;
    }

    setIsOpen(true);
    setReplyText("");
    setReplyError(null);

    if (!messages) await fetchThread();
  }

  function newestMessageRow(msgs: ContactMessageRow[] | null) {
    if (!msgs || msgs.length === 0) return null;
    return msgs[0] ?? null; // DESC
  }

  function onSendQuickReply() {
    const text = replyText.trim();
    if (isBlank(text)) return;

    const newest = newestMessageRow(messages);
    const subject =
      safeReSubject(newest?.subject ?? null) || `Re: ${contactDisplayName(contact)}`;

    setReplyError(null);

    startReply(async () => {
      try {
        await sendContactEmail({
          contact_id: contactId,
          subject,
          text,
          reply_to_message_id: newest?.id ?? null,
        });

        setReplyText("");
        await fetchThread();
      } catch (e: any) {
        setReplyError(e?.message ?? "Failed to send.");
      }
    });
  }

  return (
    <div className="contact-messages-wrap">
      <div
        className="card contact-card"
        ref={isOpen ? openCardRef : null}
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP */}
        <div className="lead-card__top">
          <div className="lead-card__titleWrap">
            <span className="lead-card__name">{contactDisplayName(contact)}</span>
            {contact.email ? <span className="lead-card__company">{contact.email}</span> : null}
          </div>

          <div className="thread-toggle__wrap">
            <button
              type="button"
              className={`caret-btn ${isOpen ? "is-open" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                toggleThread();
              }}
              aria-expanded={isOpen}
              aria-label={isOpen ? "Hide thread" : "Show thread"}
              title={isOpen ? "Hide thread" : "Show thread"}
            >
              <Icon name="caret" />
            </button>
          </div>
        </div>

        {/* DROPDOWN */}
        {isOpen ? (
          <div className="lead-thread">
            {/* DETAILS */}
            <div className="lead-details">
              <div className="lead-details__grid">
                <div className="lead-details__item">
                  <div className="muted">Email</div>
                  <div>{contact.email ?? "—"}</div>
                </div>

                <div className="lead-details__item">
                  <div className="muted">Phone</div>
                  <div>{contact.phone ?? "—"}</div>
                </div>

                <div className="lead-details__item">
                  <div className="muted">Linked companies</div>
                  <div>{Array.isArray(contact.company_ids) ? contact.company_ids.length : 0}</div>
                </div>
              </div>
            </div>

            {/* THREAD HEADER */}
            <div className="lead-thread__header">
              <div className="muted">{messages?.length ? `${messages.length} messages` : "—"}</div>
            </div>

            {/* THREAD BODY */}
            {isLoading ? (
              <div className="muted">Loading messages…</div>
            ) : loadErr ? (
              <div className="error">{loadErr}</div>
            ) : !messages || messages.length === 0 ? (
              <div className="muted">No messages yet.</div>
            ) : (
              <div className="lead-thread__list">
                {messages.map((m) => {
                  const dir = m.direction === "outbound" ? "is-outbound" : "is-inbound";
                  const title =
                    m.direction === "outbound"
                      ? `To: ${m.to_email ?? "—"}`
                      : `From: ${m.from_email ?? "—"}`;

                  return (
                    <div key={m.id} className={`lead-msg ${dir}`}>
                      <div className="lead-msg__meta">
                        <span className="lead-msg__dir">{directionLabel(m.direction)}</span>
                        <span className="lead-msg__who">{title}</span>
                        <span className="dot">•</span>
                        <span className="lead-msg__time">{fmtDate(m.occurred_at ?? null) || "—"}</span>
                      </div>

                      <div className="lead-msg__subject">{m.subject ?? "(no subject)"}</div>
                      <div className="lead-msg__preview">{m.preview ?? ""}</div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* QUICK REPLY */}
            <div className="lead-reply">
              <textarea
                className="text-darkarea"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a quick reply…"
                rows={5}
                disabled={!contact.email}
              />

              {!contact.email ? (
                <div className="muted" style={{ marginTop: 10 }}>
                  This contact has no email address.
                </div>
              ) : null}

              {replyError ? (
                <div className="error" style={{ marginTop: 10 }}>
                  {replyError}
                </div>
              ) : null}

              <div className="lead-reply__actions">
                <button
                  className="email-btn"
                  onClick={onSendQuickReply}
                  disabled={!contact.email || replyPending || isBlank(replyText)}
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
}
