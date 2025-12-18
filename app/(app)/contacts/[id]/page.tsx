import { notFound } from "next/navigation";
import SingleIntro from "@/components/single/SingleIntro";

import InlineContactCardClient from "./ui/InlineContactCardClient";

import { getContactById, getCompanyOptionsForContacts } from "@/lib/contacts/queries";
import { contactFullName } from "@/lib/contacts/types";

import { getCompaniesByContactId } from "@/lib/companies/queries";
import CompanyCard from "@/components/companies/CompanyCard";

type Props = { params: Promise<{ id?: string }> };

export default async function ContactPage({ params }: Props) {
  const { id } = await params;

  if (!id || id === "undefined") notFound();

  const [contact, companies, companyOptions] = await Promise.all([
    getContactById(id),
    getCompaniesByContactId(id),
    getCompanyOptionsForContacts(),
  ]);

  const title = contactFullName(contact) || "Contact";

  return (
    <>
      <section className="pm-section" data-entity="contact" data-id={id}>
        <div className="pm-container">
          <SingleIntro entity="contact" title={title} subtitle="Contact details" />

          <InlineContactCardClient contact={contact} companyOptions={companyOptions} />
        </div>
      </section>

      <section className="pm-section" data-entity="company">
        <div className="pm-container">
          <div className="pm-section-label">
            <span className="pm-related-section-label__text">Companies</span>
            <span className="pm-divider" />
          </div>

          {companies.length ? (
            <div className="pm-card-grid">
              {companies.map((company) => (
                <div key={company.id} className="pm-card-wrap">
                  <CompanyCard company={company} />
                </div>
              ))}
            </div>
          ) : (
            <div className="pm-muted">No companies linked to this contact.</div>
          )}
        </div>
      </section>
    </>
  );
}
