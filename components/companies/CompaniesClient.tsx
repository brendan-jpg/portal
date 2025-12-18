"use client";

import * as React from "react";
import type { Company } from "@/lib/companies/types";
import { patchCompany } from "@/lib/companies/actions";

import CompaniesList from "@/components/companies/CompaniesList";
import ArchiveIntro from "@/components/archive/ArchiveIntro";
import CreateCompanyInline from "@/components/companies/CreateCompanyInline";
import Icon from "@/components/ui/icons";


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
      <div >
<ArchiveIntro
  entity="company"
  title="Companies"
  create={{
    icon: <Icon name="plus" />,
    ariaLabel: "New company",
    panel: ({ close }) => (
      <CreateCompanyInline
        primaryContactOptions={primaryContactOptions}
        onCreated={(created) =>
          setCompanies((prev) => [created, ...prev])
        }
        onClose={close}
      />
    ),
  }}
/>

      </div>

      <CompaniesList
        companies={companies}
        onPatchCompany={onPatchCompany}
        primaryContactOptions={primaryContactOptions}
      />
    </div>
  );
}
