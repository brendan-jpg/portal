import PageIntro from "@/components/page/PageIntro";
import PayrollClient from "@/components/payroll/PayrollClient";
import { getPayrollTasksForTeam } from "@/lib/payroll/queries";
import { getTeamMembers } from "@/lib/team/queries";

export default async function PayrollPage() {
  const members = await getTeamMembers();
  const tasks = await getPayrollTasksForTeam(members);

  return (
    <div className="pm-page-grid" data-entity="payroll">
      {/* LEFT COLUMN */}
      <div className="pm-page-main">
        <PayrollClient members={members} tasks={tasks} />
      </div>

      {/* RIGHT COLUMN (reserved for future modules) */}
      <div className="pm-page-side">{/* optional modules */}</div>
    </div>
  );
}
