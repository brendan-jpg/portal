"use client";

import * as React from "react";
import type { Company } from "@/lib/companies/types";
import { patchCompany } from "@/lib/companies/actions";

import CompaniesList from "@/components/companies/CompaniesList";
import PageIntro from "@/components/page/PageIntro";
import CreateCompanyInline from "@/components/companies/CreateCompanyInline";
import Icon from "@/components/ui/icons";

import CompanyFilters, {
  type CompanySortKey,
  type CompanyStatusKey,
} from "./CompanyFilters";

import type { CompanyContactOption } from "@/components/companies/InlineCompanyCard";

type Option = { id: string; label: string };

type Props = {
  initialCompanies: Company[];
  primaryContactOptions: CompanyContactOption[];

  // filter dropdown options (optional for now)
  ownerOptions?: Option[];
  tagOptions?: Option[];
};

export default function CompaniesClient({
  initialCompanies,
  primaryContactOptions,
  ownerOptions = [],
  tagOptions = [],
}: Props) {
  const [companies, setCompanies] = React.useState<Company[]>(initialCompanies);
  const [isPending, startTransition] = React.useTransition();

  // Placeholder filter state
  const [sortKey, setSortKey] = React.useState<CompanySortKey>("name_asc");
  const [status, setStatus] = React.useState<CompanyStatusKey>("all");
  const [ownerId, setOwnerId] = React.useState("all");
  const [tagId, setTagId] = React.useState("all");

  React.useEffect(() => {
    setCompanies(initialCompanies);
  }, [initialCompanies]);

  function clearFilters() {
    setSortKey("name_asc");
    setStatus("all");
    setOwnerId("all");
    setTagId("all");
  }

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
    <div className={isPending ? "is-saving" : undefined}>
      {/* Header row */}
      <div>
        <PageIntro
          entity="company"
          left={
            <CompanyFilters
              sortKey={sortKey}
              onSortChange={setSortKey}
              status={status}
              onStatusChange={setStatus}
              ownerId={ownerId}
              onOwnerChange={setOwnerId}
              ownerOptions={ownerOptions}
              tagId={tagId}
              onTagChange={setTagId}
              tagOptions={tagOptions}
              onClear={clearFilters}
            />
          }
          create={{
            icon: <Icon name="plus" />,
            ariaLabel: "New company",
            panel: ({ close }) => (
              <CreateCompanyInline
                primaryContactOptions={primaryContactOptions}
                onCreated={(created) => setCompanies((prev) => [created, ...prev])}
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
