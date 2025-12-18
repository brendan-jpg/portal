"use client";

import * as React from "react";
import Icon from "@/components/ui/icons";
import type { Company } from "@/lib/companies/types";
import type { WebsiteCMS } from "@/lib/companies/types";

export type CompanyContactOption = { id: string; label: string };

type Mode = "edit" | "create";

type Props = {
  company: Company; // in create mode this is your draft object
  primaryContactOptions?: CompanyContactOption[];

  // existing edit behavior
  onPatchCompany?: (companyId: string, patch: Partial<Company>) => void;

  // create-mode draft wiring
  mode?: Mode;
  onDraftChange?: (patch: Partial<Company>) => void;
  onCreate?: () => void;
  onCancel?: () => void;

  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="company" />;
}

function toDateInputValue(d: unknown): string {
  if (!d) return "";
  if (typeof d === "string") return d.slice(0, 10);
  if (d instanceof Date && !Number.isNaN(d.getTime())) {
    return d.toISOString().slice(0, 10);
  }
  return "";
}

function safeJsonStringify(value: unknown) {
  if (value == null) return "";
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export default function InlineCompanyCard({
  company,
  primaryContactOptions = [],

  onPatchCompany,
  mode = "edit",
  onDraftChange,
  onCreate,
  onCancel,

  icon,
}: Props) {
  const isCreate = mode === "create";

  function patch(p: Partial<Company>) {
    if (isCreate) {
      onDraftChange?.(p);
      return;
    }

    // edit mode
    if (!onPatchCompany) return;
    onPatchCompany(company.id, p);
  }

  const primaryContactLabel =
    (company.primary_contact_id
      ? primaryContactOptions.find(
          (o) => String(o.id) === String(company.primary_contact_id)
        )?.label ?? ""
      : "") || "";

  const canSelectContact = primaryContactOptions.length > 0;

  // --- looker_studio_link (jsonb) editor ---
  const [lookerText, setLookerText] = React.useState<string>(
    safeJsonStringify((company as any).looker_studio_link)
  );
  const [lookerError, setLookerError] = React.useState<string>("");

  React.useEffect(() => {
    setLookerText(safeJsonStringify((company as any).looker_studio_link));
    setLookerError("");
  }, [company.id, (company as any).looker_studio_link]);

  function commitLookerJson() {
    const trimmed = (lookerText ?? "").trim();

    if (!trimmed) {
      setLookerError("");
      patch({ looker_studio_link: null } as any);
      return;
    }

    try {
      const parsed = JSON.parse(trimmed);
      setLookerError("");
      patch({ looker_studio_link: parsed } as any);
    } catch {
      setLookerError("Invalid JSON. Fix it (or clear the field) and click out.");
    }
  }

  const cardIcon = icon ?? defaultIcon();

  return (
    <div
      className="pm-card pm-inline-company-card pm-inline-editor"
      data-post={company.id}
      data-mode={mode}
    >
      {/* Optional: you can render your icon somewhere if you want */}
      {/* <div className="pm-card__icon">{cardIcon}</div> */}

      <div className="pm-section-label">
        <span className="pm-section-label__text">Basic Info</span>
        <span className="pm-divider"></span>
      </div>

      <div className="pm-card__row__1">
        <div className="pm-field">
          <div className="pm-label">Company name</div>
          <input
            className="pm-input"
            type="text"
            value={company.name ?? ""}
            onChange={(e) => patch({ name: e.target.value })}
            autoFocus={isCreate}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Primary contact</div>

          {canSelectContact ? (
            <select
              className="pm-input"
              value={company.primary_contact_id ?? ""}
              onChange={(e) =>
                patch({ primary_contact_id: e.target.value || null })
              }
            >
              <option value="">—</option>
              {primaryContactOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : (
            <div className="pm-input pm-muted">{primaryContactLabel || "—"}</div>
          )}
        </div>

        <div className="pm-field">
          <div className="pm-label">Business phone</div>
          <input
            className="pm-input"
            type="text"
            value={company.business_phone ?? ""}
            placeholder="(555) 555-5555"
            onChange={(e) => patch({ business_phone: e.target.value })}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Street address</div>
          <input
            className="pm-input"
            type="text"
            value={company.street_address ?? ""}
            placeholder="123 Main St, City, ST"
            onChange={(e) => patch({ street_address: e.target.value })}
          />
        </div>
      </div>

      <div className="pm-section-label">
        <span className="pm-section-label__text">Website</span>
        <span className="pm-divider"></span>
      </div>

      <div className="pm-card__row__1">
        <div className="pm-field">
          <div className="pm-label">Website</div>
          <input
            className="pm-input"
            type="text"
            value={company.website ?? ""}
            placeholder="example.com"
            onChange={(e) => patch({ website: e.target.value })}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Website CMS</div>
          <select
            className="pm-input"
            value={(company.website_cms as any) ?? ""}
            onChange={(e) =>
              patch({ website_cms: (e.target.value || null) as WebsiteCMS })
            }
          >
            <option value="">—</option>
            <option value="wordpress">WordPress</option>
            <option value="wix">Wix</option>
            <option value="squarespace">Squarespace</option>
            <option value="custom">Custom / Other</option>
          </select>
        </div>

        <div className="pm-field">
          <div className="pm-label">Website email</div>
          <input
            className="pm-input"
            type="email"
            value={company.website_email ?? ""}
            placeholder="admin@example.com"
            onChange={(e) => patch({ website_email: e.target.value })}
          />
        </div>

        <div className="pm-field">
          <div className="pm-label">Website password</div>
          <input
            className="pm-input"
            type="password"
            value={company.website_password ?? ""}
            placeholder="••••••••"
            onChange={(e) => patch({ website_password: e.target.value })}
            autoComplete="new-password"
          />
        </div>
      </div>

      <div className="pm-section-label">
        <span className="pm-section-label__text">Analytics</span>
        <span className="pm-divider"></span>
      </div>

      <div className="pm-card__row__1">
        <div className="pm-card__col__1">
          <div className="pm-field" style={{ width: "65%" }}>
            <div className="pm-label">GA4 property ID</div>
            <input
              className="pm-input"
              type="text"
              value={company.ga4_property_id ?? ""}
              placeholder="123456789"
              onChange={(e) => patch({ ga4_property_id: e.target.value })}
            />
          </div>

          <div className="pm-field" style={{ width: "30%" }}>
            <div className="pm-label">GA4 property start date</div>
            <input
              className="pm-input"
              type="date"
              value={toDateInputValue(company.ga4_property_start_date as any)}
              onChange={(e) =>
                patch({ ga4_property_start_date: e.target.value || null } as any)
              }
            />
          </div>
        </div>

        <div className="pm-field">
          <div className="pm-label">Looker Studio link</div>
          <textarea
            className="pm-input"
            rows={5}
            value={lookerText}
            placeholder='{"url":"https://...","notes":"..."}'
            onChange={(e) => setLookerText(e.target.value)}
            onBlur={commitLookerJson}
          />
          {lookerError ? (
            <div className="pm-muted" style={{ marginTop: 6 }}>
              {lookerError}
            </div>
          ) : null}
        </div>
      </div>

      {/* Create-mode footer */}
      {isCreate ? (
        <div className="pm-inline-editor__footer">
          <div className="pm-inline-editor__footer__left">
            <div className="pm-muted">
              {company.name?.trim() ? "" : "Add a company name to create."}
            </div>
          </div>

          <div className="pm-inline-editor__footer__right">
            <button
              type="button"
              className="pm-btn pm-btn--ghost"
              onClick={onCancel}
            >
              Cancel
            </button>

            <button
              type="button"
              className="pm-btn"
              onClick={onCreate}
              disabled={!company.name?.trim()}
            >
              Create
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
