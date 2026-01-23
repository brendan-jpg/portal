// app/(app)/contacts/[id]/page.tsx
import { notFound } from "next/navigation";

import InlineContactCardClient from "@/components/contacts/InlineContactCardClient";
import CompaniesList from "@/components/companies/CompaniesList";
import EntityPageTabs, { TabSection, EmptyState } from "@/components/ui/EntityPageTabs"

import {
  getContactByIdSafe,
  getCompanyOptionsForContacts,
} from "@/lib/contacts/queries";
import { getCompaniesByContactId } from "@/lib/companies/queries";

type Props = { params: Promise<{ id?: string }> };

export default async function ContactPage({ params }: Props) {
  const { id } = await params;

  if (!id || id === "undefined") notFound();

  const [contact, companyOptions, companies] = await Promise.all([
    getContactByIdSafe(id),
    getCompanyOptionsForContacts(),
    getCompaniesByContactId(id),
  ]);

  if (!contact) notFound();

  return (
    <EntityPageTabs
      entityType="contact"
      entityId={id}
      tabs={[
        {
          id: "overview",
          label: "Overview",
          content: (
            <InlineContactCardClient
              contact={contact}
              companyOptions={companyOptions}
            />
          ),
        },
        {
          id: "companies",
          label: "Companies",
          entity: "company",
          badge: companies?.length || undefined,
          content: (
            <TabSection label="Companies" entityType="company">
              {companies?.length ? (
                <CompaniesList companies={companies} />
              ) : (
                <EmptyState message="No companies linked to this contact." />
              )}
            </TabSection>
          ),
        },
      ]}
    />
  );
}