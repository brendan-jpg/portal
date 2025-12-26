import InlineCompanyCardClient from "../../../../components/companies/InlineCompanyCardClient";
import { getCompanyById } from "@/lib/companies/queries";
import { getContactOptions, getContactByIdSafe } from "@/lib/contacts/queries";
import { getProjectsByCompanyId } from "@/lib/projects/queries";
import { notFound } from "next/navigation";

import ToolbarTitleInjector from "@/components/toolbar/left/ToolbarTitleInjector";

import ContactCard from "@/components/contacts/ContactCard";
import ProjectCard from "@/components/projects/ProjectCard";

import CompanyAnalyticsSectionClient from "@/components/analytics/CompanyAnalyticsSectionClient";

type Props = { params: Promise<{ id?: string }> };

export default async function CompanyPage({ params }: Props) {
  const { id } = await params;

  if (!id || id === "undefined") notFound();

  const [company, primaryContactOptions, projects] = await Promise.all([
    getCompanyById(id),
    getContactOptions(),
    getProjectsByCompanyId(id),
  ]);

  const primaryContact = company.primary_contact_id
    ? await getContactByIdSafe(company.primary_contact_id)
    : null;

  return (
    <>
      <ToolbarTitleInjector entity="company" title={company.name ?? "Company"} />

      <div className="page-grid" data-entity="company" data-id={id}>
        {/* LEFT (2/3): everything your company page currently shows */}
        <div className="page-main">            {/* COMPANY */}
            <InlineCompanyCardClient
              company={company}
              primaryContactOptions={primaryContactOptions}
            />

            {/* PRIMARY CONTACT */}
            <section data-entity="contact">
              <div className="section-label">
                <span className="related-section-label__text">
                  Primary contact
                </span>
                <span className="divider" />
              </div>

              {primaryContact ? (
                <div className="card-wrap">
                  <ContactCard contact={primaryContact} />
                </div>
              ) : (
                <div className="muted">No primary contact set.</div>
              )}
            </section>

            {/* PROJECTS */}
            <section data-entity="project">
              <div className="section-label">
                <span className="related-section-label__text">Projects</span>
                <span className="divider" />
              </div>

              {projects.length ? (
                <div className="card-grid">
                  {projects.map((p) => (
                    <div key={p.id} className="card-wrap">
                      <ProjectCard project={p} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="muted">No projects yet.</div>
              )}
            </section>

            {/* ANALYTICS */}
            <CompanyAnalyticsSectionClient companyId={id} />
        </div>

        {/* RIGHT (1/3): module slot — you decide later */}
        <aside className="page-side" id="company-rail"></aside>
      </div>
    </>
  );
}
