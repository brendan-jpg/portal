import InlineContactCardClient from "@/components/contacts/InlineContactCardClient";
import { notFound } from "next/navigation";
import ToolbarTitleInjector from "@/components/toolbar/left/ToolbarTitleInjector";

import { getContactByIdSafe, getCompanyOptionsForContacts } from "@/lib/contacts/queries";
import { getCompaniesByContactId } from "@/lib/companies/queries";
import CompaniesList from "@/components/companies/CompaniesList";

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

  const title =
    contact.first_name || contact.last_name
      ? `${contact.first_name ?? ""} ${contact.last_name ?? ""}`.trim()
      : contact.email ?? "Contact";

  return (
    <>
      <ToolbarTitleInjector entity="contact" title={title} />

      <div className="page-grid" data-entity="contact" data-id={id}>
        <div className="page-main">
          {/* CONTACT */}
          <InlineContactCardClient contact={contact} companyOptions={companyOptions} />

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

        <aside className="page-side" id="contact-rail"></aside>
      </div>
    </>
  );
}
