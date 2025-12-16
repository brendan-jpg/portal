"use client";

import * as React from "react";
import type { Company } from "@/lib/companies/types";
import CompanyCard from "@/components/companies/CompanyCard";

type Props = {
  companies: Company[];
  onCompanySelect?: (company: Company) => void;

  // optional: if you want inline editing later
  onPatchCompany?: (companyId: string, patch: Partial<Company>) => void;

  // optional: pass through for primary contact select later
  primaryContactOptions?: { id: string; label: string }[];

  // optional: selected state styling
  selectedCompanyId?: string | null;
};

export default function CompaniesList({
  companies,
  onCompanySelect,
  onPatchCompany,
  primaryContactOptions,
  selectedCompanyId,
}: Props) {
  if (!companies.length) return <div className="pm-muted">No companies yet.</div>;

  const selectionMode = Boolean(onCompanySelect);

  return (
    <div className="pm-card-grid">
      {companies.map((c) => {
        const isSelected = selectedCompanyId === c.id;

        // Archive mode: link to details page
        // Selection mode: no link (wrapper handles click)
        const titleHref = selectionMode ? null : `/companies/${c.id}`;

        return (
          <div
            key={c.id}
            className={isSelected ? "pm-card-wrap is-selected" : "pm-card-wrap"}
            tabIndex={selectionMode ? 0 : undefined}
            role={selectionMode ? "button" : undefined}
            onClick={selectionMode ? () => onCompanySelect?.(c) : undefined}
            onKeyDown={
              selectionMode
                ? (e) => {
                    if (e.key === "Enter") onCompanySelect?.(c);
                    if (e.key === " ") {
                      e.preventDefault();
                      onCompanySelect?.(c);
                    }
                  }
                : undefined
            }
          >
            <CompanyCard
              company={c}
              primaryContactOptions={primaryContactOptions}
              onPatchCompany={onPatchCompany}
              titleHref={titleHref}
            />
          </div>
        );
      })}
    </div>
  );
}
