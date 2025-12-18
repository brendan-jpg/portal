import CompaniesClient from "@/components/companies/CompaniesClient";
import { getCompanies } from "@/lib/companies/queries";
import { getContactOptions } from "@/lib/contacts/queries";

export default async function CompaniesPage() {
  const [companies, primaryContactOptions] = await Promise.all([
    getCompanies(),
    getContactOptions(),
  ]);

  return (
    <section className="pm-section" data-entity="company">
      <div className="pm-container">
        <CompaniesClient
          initialCompanies={companies}
          primaryContactOptions={primaryContactOptions}
        />
      </div>
    </section>
  );
}
