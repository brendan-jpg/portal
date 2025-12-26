import InlineContactCardClient from "@/components/contacts/InlineContactCardClient";
import { notFound } from "next/navigation";
import ToolbarTitleInjector from "@/components/toolbar/left/ToolbarTitleInjector";


import {
  getContactByIdSafe,
  getCompanyOptionsForContacts,
} from "@/lib/contacts/queries";

type Props = { params: Promise<{ id?: string }> };

export default async function ContactPage({ params }: Props) {
  const { id } = await params;

  if (!id || id === "undefined") notFound();

  const [contact, companyOptions] = await Promise.all([
    getContactByIdSafe(id),
    getCompanyOptionsForContacts(),
  ]);

  if (!contact) notFound();

  const title =
    contact.first_name || contact.last_name
      ? `${contact.first_name ?? ""} ${contact.last_name ?? ""}`.trim()
      : contact.email ?? "Contact";

  return (
    <>
      <ToolbarTitleInjector entity="contact" title={title} />

      <div className="page-grid" data-entity="contact" data-id={id}>

        <div className="page-main">
            <InlineContactCardClient
              contact={contact}
              companyOptions={companyOptions}
            />
        </div>
    

        <aside className="page-side" id="contact-rail"></aside>
    </div>
    </>
  );
}
