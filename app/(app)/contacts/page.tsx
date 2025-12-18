import ContactsClient from "@/components/contacts/ContactsClient";
import { getContactsPageData } from "@/lib/contacts/queries";

export default async function ContactsPage() {
  const { contacts, companyOptions } = await getContactsPageData();

  return (
    <section className="pm-section" data-entity="contact">
      <div className="pm-container">
        <ContactsClient initialContacts={contacts} companyOptions={companyOptions} />
      </div>
    </section>
  );
}
