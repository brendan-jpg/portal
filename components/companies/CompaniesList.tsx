"use client";

import * as React from "react";
import type { Company } from "@/lib/companies/types";
import CompanyCard from "@/components/companies/CompanyCard";

type Props = {
  companies: Company[];

  // optional: inline editing support (company card may use it)
  onPatchCompany?: (companyId: string, patch: Partial<Company>) => void;

  // optional: primary contact select
  primaryContactOptions?: { id: string; label: string }[];
};

export default function CompaniesList({
  companies,
  onPatchCompany,
  primaryContactOptions,
}: Props) {
  if (!companies.length) {
    return <div className="muted">No companies yet.</div>;
  }

  return (
    <div className="card-grid">
      {companies.map((c) => (
        <div key={c.id} className="card-wrap">
          <CompanyCard
            company={c}
            primaryContactOptions={primaryContactOptions}
            onPatchCompany={onPatchCompany}
            titleHref={`/companies/${c.id}`}
          />
        </div>
      ))}
    </div>
  );
}
