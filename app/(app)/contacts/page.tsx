import ArchiveIntro from "@/components/archive/ArchiveIntro";
import ContactsList from "@/components/contacts/ContactsList";
import { getContacts } from "@/lib/contacts/queries";

export default async function ContactsPage() {
  const contacts = await getContacts();

  return (
    <section className="pm-section" data-entity="contact">
      <div className="pm-container">
        <ArchiveIntro entity="contact" title="Contacts" />

        <ContactsList contacts={contacts} />
      </div>
    </section>
  );
}
