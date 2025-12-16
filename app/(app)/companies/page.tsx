import CompaniesList from "@/components/companies/CompaniesList";
import { getCompanies } from "@/lib/companies/queries";
import { getContactOptions } from "@/lib/contacts/queries";
import ArchiveIntro from "@/components/archive/ArchiveIntro";

export default async function CompaniesPage() {
  const [companies, primaryContactOptions] = await Promise.all([
    getCompanies(),
    getContactOptions(),
  ]);

  return (
    <section className="pm-section" data-entity="company">
      <div className="pm-container">
        <ArchiveIntro entity="company" title="Companies" />

        <CompaniesList
          companies={companies}
          primaryContactOptions={primaryContactOptions}
        />
      </div>
    </section>
  );
}
