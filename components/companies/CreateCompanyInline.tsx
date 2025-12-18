"use client";

import * as React from "react";
import InlineCompanyCard, {
  type CompanyContactOption,
} from "@/components/companies/InlineCompanyCard";
import type { Company, WebsiteCMS } from "@/lib/companies/types";
import { createCompany, type CreateCompanyInput } from "@/lib/companies/actions";

type Props = {
  primaryContactOptions: CompanyContactOption[];
  onCreated: (created: Company) => void;
  onClose: () => void;
};

const EMPTY_DRAFT: Company = {
  id: "draft",
  name: "",
  website: null,
  website_cms: null,
  website_email: null,
  website_password: null,
  business_phone: null,
  street_address: null,
  looker_studio_link: null,
  ga4_property_id: null,
  ga4_property_start_date: null,
  primary_contact_id: null,
};

function emptyToNull(v: unknown) {
  if (v == null) return null;
  if (typeof v === "string") {
    const t = v.trim();
    return t ? t : null;
  }
  return v as any;
}

export default function CreateCompanyInline({
  primaryContactOptions,
  onCreated,
  onClose,
}: Props) {
  const [draft, setDraft] = React.useState<Company>(EMPTY_DRAFT);
  const [error, setError] = React.useState<string>("");
  const [isPending, startTransition] = React.useTransition();

  function onDraftChange(patch: Partial<Company>) {
    setDraft((d) => ({ ...d, ...patch }));
  }

  function resetDraft() {
    setDraft(EMPTY_DRAFT);
    setError("");
  }

  // Use this if you ever close from inside this component.
  // (If the parent toggle simply unmounts this component, state resets on mount anyway.)
  function handleClose() {
    resetDraft();
    onClose();
  }

  function onCreate() {
    const payload: CreateCompanyInput = {
      name: String(draft.name ?? "").trim(),

      business_phone: emptyToNull(draft.business_phone),
      street_address: emptyToNull(draft.street_address),

      website: emptyToNull(draft.website),
      website_cms: (emptyToNull(draft.website_cms) as WebsiteCMS) ?? null,
      website_email: emptyToNull(draft.website_email),
      website_password: emptyToNull(draft.website_password),

      looker_studio_link: draft.looker_studio_link ?? null,
      ga4_property_id: emptyToNull(draft.ga4_property_id),
      ga4_property_start_date: emptyToNull(draft.ga4_property_start_date),

      primary_contact_id: emptyToNull(draft.primary_contact_id),
    };

    if (!payload.name) {
      setError("Company name is required.");
      return;
    }

    setError("");

    startTransition(async () => {
      try {
        const created = await createCompany(payload);
        onCreated(created);
        resetDraft();
        onClose(); // close after successful create
      } catch (e: any) {
        setError(e?.message ?? "Failed to create company.");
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

      <InlineCompanyCard
        company={draft}
        primaryContactOptions={primaryContactOptions}
        mode="create"
        onDraftChange={onDraftChange}
        onCreate={onCreate}
        /* no onCancel anymore */
      />
    </div>
  );
}
