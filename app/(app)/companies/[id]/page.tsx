import InlineCompanyCardClient from "./ui/InlineCompanyCardClient";
import { getCompanyById } from "@/lib/companies/queries";
import { getContactOptions, getContactByIdSafe } from "@/lib/contacts/queries";
import { getProjectsByCompanyId } from "@/lib/projects/queries";
import { notFound } from "next/navigation";
import SingleIntro from "@/components/single/SingleIntro";

import ContactCard from "@/components/contacts/ContactCard";
import ProjectCard from "@/components/projects/ProjectCard";

import CompanyAnalyticsDashboard from "@/components/analytics/CompanyAnalyticsDashboard";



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
      {/* COMPANY */}
      <section className="pm-section" data-entity="company" data-id={id}>
        <div className="pm-container">
          <SingleIntro
            entity="company"
            title={company.name}
            subtitle="Company details"
          />

          <InlineCompanyCardClient
            company={company}
            primaryContactOptions={primaryContactOptions}
          />
        </div>
      </section>

      {/* PRIMARY CONTACT */}
      <section className="pm-section" data-entity="contact">
        <div className="pm-container">
          <div className="pm-section-label">
            <span className="pm-related-section-label__text">Primary contact</span>
            <span className="pm-divider" />
          </div>

          {primaryContact ? (
            <div className="pm-card-wrap">
              <ContactCard contact={primaryContact} />
            </div>
          ) : (
            <div className="pm-muted">No primary contact set.</div>
          )}
        </div>
      </section>

      {/* PROJECTS */}
      <section className="pm-section" data-entity="project">
        <div className="pm-container">
          <div className="pm-section-label">
            <span className="pm-related-section-label__text">Projects</span>
            <span className="pm-divider" />
          </div>

          {projects.length ? (
            <div className="pm-card-grid">
              {projects.map((p) => (
                <div key={p.id} className="pm-card-wrap">
                  <ProjectCard project={p} />
                </div>
              ))}
            </div>
          ) : (
            <div className="pm-muted">No projects yet.</div>
          )}
        </div>
      </section>


{/* ANALYTICS */}
<section className="pm-section" data-entity="company">
  <div className="pm-container">
    <div className="pm-section-label">
      <span className="pm-related-section-label__text">Analytics</span>
      <span className="pm-divider" />
    </div>
    <div></div>

    <CompanyAnalyticsDashboard companyId={id} />
  </div>
</section>


    </>
  );
}
