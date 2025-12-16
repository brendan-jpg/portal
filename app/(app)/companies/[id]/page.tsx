import InlineCompanyCardClient from "./ui/InlineCompanyCardClient";
import { getCompanyById } from "@/lib/companies/queries";
import { getContactOptions } from "@/lib/contacts/queries";
import { notFound } from "next/navigation";
import SingleIntro from "@/components/single/SingleIntro";

type Props = { params: Promise<{ id?: string }> };

export default async function CompanyPage({ params }: Props) {
  const { id } = await params;

  if (!id || id === "undefined") notFound();

  const [company, primaryContactOptions] = await Promise.all([
    getCompanyById(id),
    getContactOptions(),
  ]);

  return (
    <section
      className="pm-section"
      data-entity="company"
      data-id={id}
    >
      <div className="pm-container">

        {/* Page intro */}
        <SingleIntro
          entity="company"
          title={company.name}
          subtitle="Company details"
        />

        {/* Editable content */}
        <InlineCompanyCardClient
          company={company}
          primaryContactOptions={primaryContactOptions}
        />

      </div>
    </section>
  );
}
