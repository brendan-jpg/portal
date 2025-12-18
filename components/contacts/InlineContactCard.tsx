"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import { useInlineDraft } from "@/components/shared/useInlineDraft";
import type { Contact } from "@/lib/contacts/types";

type Mode = "edit" | "create";
type Option = { id: string; label: string };

type Props = {
  contact: Contact;

  companyOptions?: Option[];

  // edit mode
  onPatchContact?: (contactId: string, patch: Partial<Contact>) => void;
  onSetCompanies?: (contactId: string, companyIds: string[]) => void;

  // create mode
  mode?: Mode;
  onDraftChange?: (patch: Partial<Contact>) => void;
  onCreate?: () => void;

  /**
   * Back-compat only: keep prop so callers don't break,
   * but we intentionally do NOT render a Cancel button anymore.
   */
  onCancel?: () => void;

  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="contact" />;
}

function normOptionalText(v: string): string | null {
  const t = (v ?? "").trim();
  return t ? t : null;
}

export default function InlineContactCard({
  contact,
  companyOptions = [],
  onPatchContact,
  onSetCompanies,
  mode = "edit",
  onDraftChange,
  onCreate,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onCancel,
}: Props) {
  const isCreate = mode === "create";

  function patch(p: Partial<Contact>) {
    if (isCreate) return onDraftChange?.(p);
    return onPatchContact?.(contact.id, p);
  }

  function setCompanies(ids: string[]) {
    if (isCreate) {
      onDraftChange?.({ company_ids: ids } as any);
      return;
    }
    onSetCompanies?.(contact.id, ids);
  }

  const selectedCompanyIds = (contact.company_ids ?? []).map(String);

  /**
   * Text fields: local draft while typing, commit on blur/Enter (edit mode).
   * In create mode: we render/update via onDraftChange and ignore commits.
   */
  const firstName = useInlineDraft<string>({
    value: String(contact.first_name ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ first_name: normOptionalText(next) } as any);
    },
  });

  const lastName = useInlineDraft<string>({
    value: String(contact.last_name ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ last_name: normOptionalText(next) } as any);
    },
  });

  const email = useInlineDraft<string>({
    value: String(contact.email ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ email: normOptionalText(next) } as any);
    },
  });

  const phone = useInlineDraft<string>({
    value: String(contact.phone ?? ""),
    onCommit: async (next) => {
      if (isCreate) return;
      patch({ phone: normOptionalText(next) } as any);
    },
  });

  const canCreate =
    Boolean((contact.first_name ?? "").trim()) ||
    Boolean((contact.last_name ?? "").trim()) ||
    Boolean((contact.email ?? "").trim());

  return (
    <div
      className="pm-card pm-inline-contact-card pm-inline-editor"
      data-post={contact.id}
      data-mode={mode}
    >
      <div className="pm-section-label">
        <span className="pm-section-label__text">Basic Info</span>
        <span className="pm-divider" />
      </div>

      <div className="pm-card__row__1">
        <div className="pm-field">
          <div className="pm-label">First name</div>
          <input
            className="pm-input"
            type="text"
            value={isCreate ? (contact.first_name ?? "") : firstName.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ first_name: v || null } as any);
              else firstName.setDraft(v);
            }}
            onFocus={isCreate ? undefined : firstName.bind.onFocus}
            onBlur={isCreate ? undefined : firstName.bind.onBlur}
            onKeyDown={isCreate ? undefined : firstName.bind.onKeyDown}
            autoFocus={isCreate}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Last name</div>
          <input
            className="pm-input"
            type="text"
            value={isCreate ? (contact.last_name ?? "") : lastName.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ last_name: v || null } as any);
              else lastName.setDraft(v);
            }}
            onFocus={isCreate ? undefined : lastName.bind.onFocus}
            onBlur={isCreate ? undefined : lastName.bind.onBlur}
            onKeyDown={isCreate ? undefined : lastName.bind.onKeyDown}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Email</div>
          <input
            className="pm-input"
            type="email"
            value={isCreate ? (contact.email ?? "") : email.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ email: v || null } as any);
              else email.setDraft(v);
            }}
            onFocus={isCreate ? undefined : email.bind.onFocus}
            onBlur={isCreate ? undefined : email.bind.onBlur}
            onKeyDown={isCreate ? undefined : email.bind.onKeyDown}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Phone</div>
          <input
            className="pm-input"
            type="text"
            value={isCreate ? (contact.phone ?? "") : phone.draft}
            onChange={(e) => {
              const v = e.target.value;
              if (isCreate) patch({ phone: v || null } as any);
              else phone.setDraft(v);
            }}
            onFocus={isCreate ? undefined : phone.bind.onFocus}
            onBlur={isCreate ? undefined : phone.bind.onBlur}
            onKeyDown={isCreate ? undefined : phone.bind.onKeyDown}
          />
        </div>
      </div>

      <div className="pm-section-label">
        <span className="pm-section-label__text">Companies</span>
        <span className="pm-divider" />
      </div>

      <div className="pm-card__row__1">
        <div className="pm-field" style={{ width: "100%" }}>
          <select
            className="pm-desc"
            multiple
            value={selectedCompanyIds}
            onChange={(e) => {
              const ids = Array.from(e.target.selectedOptions).map((o) =>
                String(o.value)
              );
              setCompanies(ids);
            }}
            size={Math.min(8, Math.max(3, companyOptions.length || 3))}
          >
            {companyOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>

          <div className="pm-muted" style={{ marginTop: 6 }}>
            Hold Ctrl (Windows) / Cmd (Mac) to select multiple.
          </div>
        </div>
      </div>

      {/* Create-mode footer (Cancel removed) */}
      {isCreate ? (
        <div className="pm-inline-editor__footer">
          <div className="pm-inline-editor__footer__right">
            <button
              type="button"
              className="pm-create-btn"
              onClick={onCreate}
              disabled={!canCreate}
            >
              Create
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
