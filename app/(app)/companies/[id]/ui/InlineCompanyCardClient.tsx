"use client";

import * as React from "react";
import InlineCompanyCard from "@/components/companies/InlineCompanyCard";
import type { Company } from "@/lib/companies/types";
import type { CompanyContactOption } from "@/components/companies/InlineCompanyCard";
import { patchCompany } from "@/lib/companies/actions";

type Props = {
  company: Company;
  primaryContactOptions: CompanyContactOption[];
};

export default function InlineCompanyCardClient({
  company: initialCompany,
  primaryContactOptions,
}: Props) {
  const [company, setCompany] = React.useState(initialCompany);
  const [isPending, startTransition] = React.useTransition();

  function onPatchCompany(companyId: string, patch: Partial<Company>) {
    // optimistic update
    setCompany((prev) => ({ ...prev, ...patch }));

    startTransition(async () => {
      const updated = await patchCompany(companyId, patch);
      setCompany(updated);
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      <InlineCompanyCard
        company={company}
        primaryContactOptions={primaryContactOptions}
        onPatchCompany={onPatchCompany}
      />
    </div>
  );
}
