// app/(app)/contacts/page.tsx
import ContactsClient from "@/components/contacts/ContactsClient";
import { getContactsPageData } from "@/lib/contacts/queries";

export const dynamic = "force-dynamic";

export default async function ContactsPage() {
  const { contacts, companyOptions } = await getContactsPageData();

  return (
    <ContactsClient
      initialContacts={contacts}
      companyOptions={companyOptions}
      ownerOptions={[]} // placeholder for now
    />
  );
}
