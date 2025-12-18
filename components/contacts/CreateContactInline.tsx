"use client";

import * as React from "react";
import InlineContactCard from "@/components/contacts/InlineContactCard";
import type { Contact } from "@/lib/contacts/types";
import { createContact, type CreateContactInput } from "@/lib/contacts/actions";

type Option = { id: string; label: string };

type Props = {
  companyOptions: Option[];
  onCreated: (created: Contact) => void;
  onClose: () => void;
};

const EMPTY_DRAFT: Contact = {
  id: "draft",
  first_name: null,
  last_name: null,
  email: null,
  phone: null,
  linked_user_id: null,
  company_ids: [],
};

function emptyToNull(v: unknown) {
  if (v == null) return null;
  if (typeof v === "string") {
    const t = v.trim();
    return t ? t : null;
  }
  return v as any;
}

export default function CreateContactInline({
  companyOptions,
  onCreated,
  onClose,
}: Props) {
  const [draft, setDraft] = React.useState<Contact>(EMPTY_DRAFT);
  const [error, setError] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  function onDraftChange(patch: Partial<Contact>) {
    setDraft((d) => ({ ...d, ...patch }));
  }

  function resetDraft() {
    setDraft(EMPTY_DRAFT);
    setError("");
  }

  // If you ever close from inside this component, use this.
  function handleClose() {
    resetDraft();
    onClose();
  }

  function onCreate() {
    const payload: CreateContactInput = {
      first_name: emptyToNull(draft.first_name),
      last_name: emptyToNull(draft.last_name),
      email: emptyToNull(draft.email),
      phone: emptyToNull(draft.phone),
      linked_user_id: emptyToNull(draft.linked_user_id),
      company_ids: (draft.company_ids ?? []).map(String),
    };

    const hasAny =
      (payload.first_name ?? "") ||
      (payload.last_name ?? "") ||
      (payload.email ?? "");

    if (!hasAny) {
      setError("Add at least a name or email to create a contact.");
      return;
    }

    setError("");

    startTransition(async () => {
      try {
        const created = await createContact(payload);
        onCreated(created);
        resetDraft();
        onClose(); // close after successful create
      } catch (e: any) {
        setError(e?.message ?? "Failed to create contact.");
      }
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      {error ? (
        <div className="pm-muted" style={{ marginBottom: 12 }}>
          {error}
        </div>
      ) : null}

      <InlineContactCard
        contact={draft}
        companyOptions={companyOptions}
        mode="create"
        onDraftChange={onDraftChange}
        onCreate={onCreate}
        /* no onCancel anymore */
      />
    </div>
  );
}
