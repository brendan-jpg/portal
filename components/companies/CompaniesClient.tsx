"use client";

import * as React from "react";
import type { Company } from "@/lib/companies/types";

import CompaniesList from "@/components/companies/CompaniesList";
import CreateCompanyInline from "@/components/companies/CreateCompanyInline";
import Icon from "@/components/ui/icons";
import { ToolbarLeftInline } from "@/components/toolbar/left/ToolbarLeftInline";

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

  // Filter state
  const [sortKey, setSortKey] = React.useState<CompanySortKey>("name_asc");
  const [status, setStatus] = React.useState<CompanyStatusKey>("all");
  const [ownerId, setOwnerId] = React.useState("all");
  const [tagId, setTagId] = React.useState("all");

  // Create panel state
  const [createPanelOpen, setCreatePanelOpen] = React.useState(false);

  React.useEffect(() => {
    setCompanies(initialCompanies);
  }, [initialCompanies]);

  function clearFilters() {
    setSortKey("name_asc");
    setStatus("all");
    setOwnerId("all");
    setTagId("all");
  }

  // Memoize the toolbar content (filters + new button)
  const toolbarContent = React.useMemo(
    () => (
      <>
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
        <button
          type="button"
          data-entity="company"
          className="new-toggle-btn"
            onClick={() => setCreatePanelOpen((prev) => !prev)} // ✅ Toggle instead of always true
          aria-label="New company"
            aria-expanded={createPanelOpen}

        >
          <Icon name="plus" />
        </button>
      </>
    ),
    [
      sortKey,
      status,
      ownerId,
      ownerOptions,
      tagId,
      tagOptions,
      createPanelOpen,
    ]
  );

  return (
    <>
      {/* Inject filters + new button into the toolbar */}
      <ToolbarLeftInline>{toolbarContent}</ToolbarLeftInline>

      <div className="page-grid" data-entity="company">
        {/* MAIN */}
        <div className="page-main">
                {/* Create panel modal/overlay */}
      {createPanelOpen && (
        <CreateCompanyInline
          primaryContactOptions={primaryContactOptions}
          onCreated={(created) => {
            setCompanies((prev) => [created, ...prev]);
            setCreatePanelOpen(false);
          }}
          onClose={() => setCreatePanelOpen(false)}
        />
      )}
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
    </>
  );
}