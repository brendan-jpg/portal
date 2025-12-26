"use client";

import * as React from "react";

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

export type CreateLeadInput = {
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  phone?: string | null;
  status?: string | null;
  owner_user_id?: string | null;
};

type Props = {
  onCreate: (input: CreateLeadInput) => Promise<LeadRow>;
  onCreated?: (created: LeadRow) => void;
  onClose: () => void;
  initialLead?: Partial<CreateLeadInput>;
};

function clean(v: unknown) {
  const s = String(v ?? "").trim();
  return s.length ? s : "";
}

export default function CreateLeadInline({
  onCreate,
  onCreated,
  onClose,
  initialLead,
}: Props) {
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const [email, setEmail] = React.useState(clean(initialLead?.email));
  const [firstName, setFirstName] = React.useState(clean(initialLead?.first_name));
  const [lastName, setLastName] = React.useState(clean(initialLead?.last_name));
  const [companyName, setCompanyName] = React.useState(clean(initialLead?.company_name));
  const [phone, setPhone] = React.useState(clean(initialLead?.phone));
  const [status, setStatus] = React.useState(clean(initialLead?.status ?? "new"));

  // If the panel is re-used for lead conversion etc.
  React.useEffect(() => {
    if (!initialLead) return;
    setEmail(clean(initialLead.email));
    setFirstName(clean(initialLead.first_name));
    setLastName(clean(initialLead.last_name));
    setCompanyName(clean(initialLead.company_name));
    setPhone(clean(initialLead.phone));
    setStatus(clean(initialLead.status ?? "new"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(initialLead ?? {})]);

  function validate(): string | null {
    if (!email) return "Email is required.";
    // lightweight email check (avoid over-validating)
    if (!email.includes("@")) return "Please enter a valid email address.";
    return null;
  }

  function resetForm() {
    setEmail("");
    setFirstName("");
    setLastName("");
    setCompanyName("");
    setPhone("");
    setStatus("new");
  }

  async function submit() {
    setError(null);
    const v = validate();
    if (v) {
      setError(v);
      return;
    }

    const payload: CreateLeadInput = {
      email: clean(email),
      first_name: clean(firstName) || null,
      last_name: clean(lastName) || null,
      company_name: clean(companyName) || null,
      phone: clean(phone) || null,
      status: clean(status) || null,
    };

    startTransition(async () => {
      try {
        const created = await onCreate(payload);
        onCreated?.(created);
        resetForm();
        onClose();
      } catch (e: any) {
        console.error(e);
        setError(e?.message ? String(e.message) : "Failed to create lead.");
      }
    });
  }

  return (
    <div className={`card inline-editor${pending ? " is-saving" : ""}`}>
      <div className="section-label" style={{ marginBottom: 10 }}>
        <span className="section-label__text">New Lead</span>
      </div>

      <div className="grid-2" style={{ gap: 10 }}>
        <label className="field">
          <span className="label">Email</span>
          <input
            className="input"
            type="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="off"
          />
        </label>

        <label className="field">
          <span className="label">Status</span>
          <input
            className="input"
            type="text"
            placeholder="new"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            autoComplete="off"
          />
        </label>

        <label className="field">
          <span className="label">First name</span>
          <input
            className="input"
            type="text"
            placeholder="First name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            autoComplete="off"
          />
        </label>

        <label className="field">
          <span className="label">Last name</span>
          <input
            className="input"
            type="text"
            placeholder="Last name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            autoComplete="off"
          />
        </label>

        <label className="field">
          <span className="label">Company</span>
          <input
            className="input"
            type="text"
            placeholder="Company name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            autoComplete="off"
          />
        </label>

        <label className="field">
          <span className="label">Phone</span>
          <input
            className="input"
            type="text"
            placeholder="(555) 555-5555"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="off"
          />
        </label>
      </div>

      {error ? (
        <>
          <div className="divider-1" role="separator" />
          <div className="muted" style={{ opacity: 0.9 }}>
            {error}
          </div>
        </>
      ) : null}

      <div className="divider-1" role="separator" />

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <button type="button" className="btn btn--ghost" onClick={onClose} disabled={pending}>
          Cancel
        </button>

        <button
          type="button"
          className="create-btn"
          onClick={submit}
          disabled={pending}
          style={{ marginTop: 0, width: "auto", minWidth: 120 }}
        >
          {pending ? "Creating…" : "Create"}
        </button>
      </div>
    </div>
  );
}
