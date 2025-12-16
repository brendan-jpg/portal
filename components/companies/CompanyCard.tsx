"use client";

import * as React from "react";
import Link from "next/link";
import Icon from "@/components/ui/icons";

export type CompanyContactOption = { id: string; label: string };

export type Company = {
  id: string;
  name: string;

  primary_contact_id?: string | null;
  website?: string | null;
  business_phone?: string | null;

  // UI-only (optional)
  primary_contact_label?: string | null;
  href?: string | null;
};

type Props = {
  company: Company;
  primaryContactOptions?: CompanyContactOption[];
  onPatchCompany?: (companyId: string, patch: Partial<Company>) => void;

  /**
   * If null/undefined:
   * - read-only cards link to /companies/[id]
   * - inline cards don't have to link (pass titleHref={null})
   */
  titleHref?: string | null;

  icon?: React.ReactNode;
};

function defaultIcon() {
  return <Icon name="company" />;
}

function normalizeTel(raw: string) {
  return (raw ?? "").trim().replace(/[^\d+]/g, "");
}

function normalizeUrl(raw: string) {
  const s = (raw ?? "").trim();
  if (!s) return "";
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  return `https://${s}`;
}

export default function CompanyCard({
  company,
  primaryContactOptions,
  onPatchCompany,
  titleHref,
  icon,
}: Props) {
  const canEdit = Boolean(onPatchCompany);
  const canSelectContact = canEdit && Boolean(primaryContactOptions?.length);

  // Default behavior:
  // - If read-only: link to /companies/[id]
  // - If inline: no link unless you explicitly pass one
  const href =
    titleHref === undefined
      ? canEdit
        ? null
        : `/companies/${company.id}`
      : titleHref ?? company.href ?? null;

  function patch(p: Partial<Company>) {
    onPatchCompany?.(company.id, p);
  }

  const primaryContactLabel =
    company.primary_contact_label ??
    (company.primary_contact_id
      ? primaryContactOptions?.find(
          (o) => String(o.id) === String(company.primary_contact_id)
        )?.label ?? ""
      : "");

  const websiteHref = company.website ? normalizeUrl(company.website) : "";
  const telHref = company.business_phone
    ? `tel:${normalizeTel(company.business_phone)}`
    : "";

  return (
    <div className="pm-card pm-company-card pm-inline-editor" data-post={company.id}>
      <div className="pm-card__row__1">
        <div className="pm-card__col__1">
          <div className="pm-card__title_icon_wrap">
            {href ? (
              <Link className="pm-card__icon" href={href}>
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Company</span>
                  <span className="pm-card__title_value">{company.name}</span>
                </div>
              </Link>
            ) : (
              <div className="pm-card__icon">
                {icon ?? defaultIcon()}
                <div className="pm-card__title">
                  <span className="pm-card__title_kicker">Company</span>
                  <span className="pm-card__title_value">{company.name}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pm-card__col__2">
          {/* Primary contact */}
          <div className="pm-field">
            <div className="pm-label">Primary contact</div>

            {!canEdit ? (
              <div className="pm-input">{primaryContactLabel}</div>
            ) : canSelectContact ? (
              <select
                className="pm-input"
                value={company.primary_contact_id ?? ""}
                onChange={(e) => patch({ primary_contact_id: e.target.value || null })}
              >
                <option value="">—</option>
                {primaryContactOptions!.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              // If you want to allow "free text" here, you should store it on CONTACT, not COMPANY.
              // So for now, just show the label as read-only even on inline pages without options.
              <div className="pm-input">{primaryContactLabel}</div>
            )}
          </div>

          {/* Website */}
          <div className="pm-field">
            <div className="pm-label">Website</div>

            {company.website ? (
              <a className="pm-input" href={websiteHref} target="_blank" rel="noreferrer">
                {company.website}
              </a>
            ) : canEdit ? (
              <input
                className="pm-input"
                type="url"
                value={company.website ?? ""}
                onChange={(e) => patch({ website: e.target.value })}
              />
            ) : (
              <div className="pm-input" />
            )}
          </div>

          {/* Business phone */}
          <div className="pm-field">
            <div className="pm-label">Business phone</div>

            {company.business_phone ? (
              <a className="pm-input" href={telHref}>
                {company.business_phone}
              </a>
            ) : canEdit ? (
              <input
                className="pm-input"
                type="text"
                value={company.business_phone ?? ""}
                onChange={(e) => patch({ business_phone: e.target.value })}
              />
            ) : (
              <div className="pm-input" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
