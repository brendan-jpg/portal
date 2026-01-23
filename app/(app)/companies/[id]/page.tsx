import { notFound } from "next/navigation";

import InlineCompanyCardClient from "@/components/companies/InlineCompanyCardClient";
import ContactCard from "@/components/contacts/ContactCard";
import ProjectCard from "@/components/projects/ProjectCard";
import CompanyAnalyticsSectionClient from "@/components/analytics/CompanyAnalyticsSectionClient";
import EntityPageTabs, { TabSection, EmptyState } from "@/components/ui/EntityPageTabs";

import { getCompanyById } from "@/lib/companies/queries";
import { getContactOptions, getContactByIdSafe } from "@/lib/contacts/queries";
import { getProjectsByCompanyId } from "@/lib/projects/queries";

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
    <EntityPageTabs
      entityType="company"
      entityId={id}
      tabs={[
        {
          id: "overview",
          label: "Overview",
          entity: "company",
          content: (
            <InlineCompanyCardClient
              company={company}
              primaryContactOptions={primaryContactOptions}
            />
          ),
        },
        {
          id: "contact",
          label: "Primary Contact",
          entity: "contact",
          badge: primaryContact ? 1 : undefined,
          content: (
            <TabSection label="Primary contact" entityType="contact">
              {primaryContact ? (
                <div className="card-grid">
                  <ContactCard contact={primaryContact} />
                </div>
              ) : (
                <EmptyState message="No primary contact set." />
              )}
            </TabSection>
          ),
        },
        {
          id: "projects",
          label: "Projects",
          entity: "project",

          badge: projects.length || undefined,
          content: (
            <TabSection label="Projects" entityType="project">
              {projects.length ? (
                <div className="card-grid">
                  {projects.map((p) => (
                    <ProjectCard key={p.id} project={p} />
                  ))}
                </div>
              ) : (
                <EmptyState message="No projects yet." />
              )}
            </TabSection>
          ),
        },
                {
          id: "seo-data",
          label: "SEO Data",
          entity: "base",
          content: <CompanyAnalyticsSectionClient companyId={id} />
        },
        {
          id: "ads-data",
          label: "Ads Data",
          entity: "base",
          content: <div>TODO</div>,
        },
      ]}
    />
  );
}