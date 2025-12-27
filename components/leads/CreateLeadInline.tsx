"use client";

import * as React from "react";
import type { Lead } from "@/lib/leads/types";

type Props = {
  onCreate: (input: CreateLeadInput) => Promise<Lead>;
  onCreated: () => void;
  onClose: () => void;
};

type CreateLeadInput = {
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  phone?: string | null;
  website?: string | null;
  notes?: string | null;
  status?: string;
  owner_user_id?: string | null;
};

const EMPTY_DRAFT = {
  email: "",
  first_name: "",
  last_name: "",
  company_name: "",
  phone: "",
  website: "",
  notes: "",
};

function emptyToNull(v: unknown) {
  if (v == null) return null;
  if (typeof v === "string") {
    const t = v.trim();
    return t ? t : null;
  }
  return v as any;
}

export default function CreateLeadInline({
  onCreate,
  onCreated,
  onClose,
}: Props) {
  const [draft, setDraft] = React.useState(EMPTY_DRAFT);
  const [error, setError] = React.useState<string>("");
  const [isPending, startTransition] = React.useTransition();

  function onDraftChange(patch: Partial<typeof EMPTY_DRAFT>) {
    setDraft((d) => ({ ...d, ...patch }));
  }

  function resetDraft() {
    setDraft(EMPTY_DRAFT);
    setError("");
  }

  function handleCreate() {
    const payload: CreateLeadInput = {
      email: String(draft.email ?? "").trim(),
      first_name: emptyToNull(draft.first_name),
      last_name: emptyToNull(draft.last_name),
      company_name: emptyToNull(draft.company_name),
      phone: emptyToNull(draft.phone),
      website: emptyToNull(draft.website),
      notes: emptyToNull(draft.notes),
      status: "new",
    };

    if (!payload.email) {
      setError("Email is required.");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(payload.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setError("");

    startTransition(async () => {
      try {
        await onCreate(payload);
        onCreated();
        resetDraft();
        onClose();
      } catch (e: any) {
        setError(e?.message ?? "Failed to create lead.");
      }
    });
  }

  return (
    <div className={isPending ? "is-saving" : undefined}>
      <div className="card inline-company-card inline-editor">
        <div className="inline-form__header">
          <h3>New Lead</h3>
        </div>

        {error ? (
          <div className="error" style={{ marginBottom: 12 }}>
            {error}
          </div>
        ) : null}

        <div className="inline-form__body">
          <div className="field">
            <label className="label">Email *</label>
            <input
              className="input"
              type="email"
              value={draft.email}
              onChange={(e) => onDraftChange({ email: e.target.value })}
              placeholder="email@example.com"
              autoFocus
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label className="label">First name</label>
              <input
                className="input"
                type="text"
                value={draft.first_name}
                onChange={(e) => onDraftChange({ first_name: e.target.value })}
                placeholder="John"
              />
            </div>

            <div className="field">
              <label className="label">Last name</label>
              <input
                className="input"
                type="text"
                value={draft.last_name}
                onChange={(e) => onDraftChange({ last_name: e.target.value })}
                placeholder="Doe"
              />
            </div>
          </div>

          <div className="field">
            <label className="label">Company name</label>
            <input
              className="input"
              type="text"
              value={draft.company_name}
              onChange={(e) => onDraftChange({ company_name: e.target.value })}
              placeholder="Acme Inc."
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label className="label">Phone</label>
              <input
                className="input"
                type="tel"
                value={draft.phone}
                onChange={(e) => onDraftChange({ phone: e.target.value })}
                placeholder="+1 (555) 123-4567"
              />
            </div>

            <div className="field">
              <label className="label">Website</label>
              <input
                className="input"
                type="url"
                value={draft.website}
                onChange={(e) => onDraftChange({ website: e.target.value })}
                placeholder="https://example.com"
              />
            </div>
          </div>

          <div className="field">
            <label className="label">Notes</label>
            <textarea
              className="text-lightarea"
              value={draft.notes}
              onChange={(e) => onDraftChange({ notes: e.target.value })}
              placeholder="Add any additional notes..."
              rows={3}
            />
          </div>
        </div>

        <div className="inline-form__footer">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={handleCreate}
            disabled={isPending || !draft.email.trim()}
          >
            {isPending ? "Creating..." : "Create Lead"}
          </button>
        </div>
      </div>
    </div>
  );
}