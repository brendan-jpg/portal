"use client";

import * as React from "react";
import { sendLeadEmail } from "@/lib/leads/actions";
import Icon from "@/components/ui/icons";

type LeadRow = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  phone: string | null;
  status: string;
  convo?: { id: string } | null;
};

type Props = {
  open: boolean;
  lead: LeadRow | null;
  onClose: () => void;
};

function isBlank(v: any) {
  return v == null || String(v).trim() === "";
}

function leadName(l: LeadRow) {
  const n = `${l.first_name ?? ""} ${l.last_name ?? ""}`.trim();
  return n || l.company_name || l.email;
}

export default function LeadEmailModal({ open, lead, onClose }: Props) {
  // ✅ Hooks must be unconditional (always called)
  const [subject, setSubject] = React.useState("");
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  // Reset when a new lead opens (or when opening)
  React.useEffect(() => {
    if (!open || !lead) return;
    setError(null);
    setSubject("");
    setText("");
  }, [open, lead?.id]);

  const canSend = open && !!lead && !isPending && !isBlank(subject) && !isBlank(text);

  function onSend() {
    if (!lead) return;

    setError(null);

    startTransition(async () => {
      try {
        await sendLeadEmail({
          lead_id: lead.id,
          subject: subject.trim(),
          text: text.trim(),
        });
        onClose();
      } catch (e: any) {
        setError(e?.message ?? "Failed to send.");
      }
    });
  }

  // ✅ Return null AFTER hooks
  if (!open || !lead) return null;

  return (
    <div className="pm-modal">
      <div className="pm-modal__backdrop" onClick={onClose} />

      <div className="pm-modal__panel" role="dialog" aria-modal="true">
        <div className="pm-modal__header">
          <div>
            <div className="pm-modal__title">Email lead</div>
            <div className="pm-muted">
              To: {leadName(lead)} — {lead.email}
            </div>
          </div>

          <button
            type="button"
            className="pm-close-btn"
            onClick={onClose}
            aria-label="Close"
            title="Close"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="pm-modal__body">
          <label className="pm-label">Subject</label>
          <input
            className="pm-input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject…"
          />

          <div style={{ height: 12 }} />

          <label className="pm-label">Message</label>
          <textarea
            className="pm-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write your email…"
            rows={10}
          />

          {error && (
            <div className="pm-error" style={{ marginTop: 12 }}>
              {error}
            </div>
          )}
        </div>

        <div className="pm-modal__footer">
          <button
            className="pm-email-btn"
            onClick={onSend}
            disabled={!canSend}
          >
            {isPending ? "Sending…" : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}
