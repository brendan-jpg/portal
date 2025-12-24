import CompaniesClient from "@/components/companies/CompaniesClient";
import { getCompanies } from "@/lib/companies/queries";
import { getContactOptions } from "@/lib/contacts/queries";

export default async function CompaniesPage() {
  const [companies, primaryContactOptions] = await Promise.all([
    getCompanies(),
    getContactOptions(),
  ]);

  return (
    <div className="pm-page-grid" data-entity="company">
      {/* LEFT COLUMN */}
      <div className="pm-page-main">
        <CompaniesClient
          initialCompanies={companies}
          primaryContactOptions={primaryContactOptions}
        />
      </div>

      {/* RIGHT COLUMN (reserved for future modules) */}
      <div className="pm-page-side">
        {/* optional: stats, insights, activity */}
      </div>
    </div>
  );
}
