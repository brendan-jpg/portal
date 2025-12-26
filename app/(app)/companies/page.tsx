import CompaniesClient from "@/components/companies/CompaniesClient";
import { getCompanies } from "@/lib/companies/queries";
import { getCompanyOptionsForContacts } from "@/lib/contacts/queries";

export default async function CompaniesPage() {
  const companies = await getCompanies();

  const primaryContactOptions = await getCompanyOptionsForContacts().catch(
    () => []
  );

  return (
    <div className="page-grid" data-entity="company">
      {/* LEFT COLUMN */}
      <div className="page-main">
        <CompaniesClient
          initialCompanies={companies}
          primaryContactOptions={primaryContactOptions}
          ownerOptions={[]} // placeholder
          tagOptions={[]}   // placeholder
        />
      </div>

      {/* RIGHT COLUMN */}
      <div className="page-side">
        <div className="side-stack">
          {/* Fake Module #1 */}
          <div className="card side-card">
            <div className="card-header">
              <span className="card-title">Company Insights</span>
            </div>
            <div className="card-body">
              <p className="muted">
                Analytics, health score, or activity summary will live here.
              </p>
            </div>
          </div>

          {/* Fake Module #2 */}
          <div className="card side-card">
            <div className="card-header">
              <span className="card-title">Recent Activity</span>
            </div>
            <div className="card-body">
              <p className="muted">
                Timeline of updates, notes, and changes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
