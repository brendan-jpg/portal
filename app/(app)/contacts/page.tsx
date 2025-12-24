import ContactsClient from "@/components/contacts/ContactsClient";
import { getContactsPageData } from "@/lib/contacts/queries";

export default async function ContactsPage() {
  const { contacts, companyOptions } = await getContactsPageData();

  return (
    <div className="pm-page-grid" data-entity="contact">
      {/* LEFT COLUMN */}
      <div className="pm-page-main">
        <ContactsClient initialContacts={contacts} companyOptions={companyOptions} />
      </div>

      {/* RIGHT COLUMN (reserved for future modules) */}
      <div className="pm-page-side">{/* optional modules */}</div>
    </div>
  );
}
