"use client";

import * as React from "react";
import type { Company } from "@/lib/companies/types";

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

  return (
    <div className="page-grid" data-entity="company">
      {/* MAIN */}
      <div className="page-main">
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

      <CompaniesList
        companies={companies}
        // READ-ONLY archive: no onPatchCompany
        primaryContactOptions={primaryContactOptions}
      />
    </div>
      {/* SIDE (read-only details) */}
      <aside className="page-side" id="companies-rail">
          <div className="muted">Select a company to view details.</div>
      </aside>
    </div>
  );
}
