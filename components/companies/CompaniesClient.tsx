"use client";

import * as React from "react";
import type { Company } from "@/lib/companies/types";
import { patchCompany } from "@/lib/companies/actions";

import CompaniesList from "@/components/companies/CompaniesList";
import ArchiveIntro from "@/components/archive/ArchiveIntro";
import ArchiveCreate from "@/components/archive/ArchiveCreate";
import CreateCompanyInline from "@/components/companies/CreateCompanyInline";

import type { CompanyContactOption } from "@/components/companies/InlineCompanyCard";

type Props = {
  initialCompanies: Company[];
  primaryContactOptions: CompanyContactOption[];
};

export default function CompaniesClient({
  initialCompanies,
  primaryContactOptions,
}: Props) {
  const [companies, setCompanies] = React.useState<Company[]>(initialCompanies);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setCompanies(initialCompanies);
  }, [initialCompanies]);

  function onPatchCompany(companyId: string, patch: Partial<Company>) {
    setCompanies((prev) =>
      prev.map((c) => (c.id === companyId ? { ...c, ...patch } : c))
    );

    startTransition(async () => {
      const updated = await patchCompany(companyId, patch);
      setCompanies((prev) =>
        prev.map((c) => (c.id === companyId ? updated : c))
      );
    });
  }

  return (
    <div className={isPending ? "pm-is-saving" : undefined}>
      {/* Header row */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <ArchiveIntro entity="company" title="Companies" />

        <ArchiveCreate buttonLabel="New company">
          {({ close }: { close: () => void }) => (
            <CreateCompanyInline
              primaryContactOptions={primaryContactOptions}
              onCreated={(created) =>
                setCompanies((prev) => [created, ...prev])
              }
              onClose={close}
            />
          )}
        </ArchiveCreate>
      </div>

      <CompaniesList
        companies={companies}
        onPatchCompany={onPatchCompany}
        primaryContactOptions={primaryContactOptions}
      />
    </div>
  );
}
