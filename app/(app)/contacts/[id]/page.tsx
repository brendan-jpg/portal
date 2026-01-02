// app/(app)/contacts/[id]/page.tsx
import InlineContactCardClient from "@/components/contacts/InlineContactCardClient";
import { notFound } from "next/navigation";

import {
  getContactByIdSafe,
  getCompanyOptionsForContacts,
} from "@/lib/contacts/queries";

import { getCompaniesByContactId } from "@/lib/companies/queries";
import CompaniesList from "@/components/companies/CompaniesList";

import ContactMessagesModule from "@/components/contacts/messages/ContactMessagesModule";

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
    <>
      <div className="page-grid" data-entity="contact" data-id={id}>
        {/* LEFT (2/3): main content */}
        <div className="page-main">
          <div className="section-grid">
            {/* CONTACT */}
            <InlineContactCardClient
              contact={contact}
              companyOptions={companyOptions}
            />

            {/* COMPANIES */}
            <section data-entity="company">
              <div className="section-label">
                <span className="related-section-label__text">Companies</span>
                <span className="divider" />
              </div>

              {companies?.length ? (
                <CompaniesList companies={companies} />
              ) : (
                <div className="muted">No companies linked to this contact.</div>
              )}
            </section>
          </div>
        </div>

        {/* RIGHT (1/3): rail slot */}
        <aside className="page-side" id="contact-rail"><ContactMessagesModule contactId={id} contact={contact} /></aside>
      </div>
    </>
  );
}
