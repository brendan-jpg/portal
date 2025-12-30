import CompaniesClient from "@/components/companies/CompaniesClient";
import { getCompanies } from "@/lib/companies/queries";
import { getContactOptions } from "@/lib/contacts/queries";

export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const companies = await getCompanies();
  const primaryContactOptions = await getContactOptions().catch(() => []);

  return (
    <CompaniesClient
      initialCompanies={companies}
      primaryContactOptions={primaryContactOptions}
      ownerOptions={[]} // placeholder
      tagOptions={[]} // placeholder
    />
  );
}
