import ArchiveIntro from "@/components/archive/ArchiveIntro";
import PayrollClient from "@/components/payroll/PayrollClient";
import { getPayrollTasksForTeam } from "@/lib/payroll/queries";
import { getTeamMembers } from "@/lib/team/queries";

export default async function PayrollPage() {
  const members = await getTeamMembers();
  const tasks = await getPayrollTasksForTeam(members);

  return (
    <section className="pm-section" data-entity="payroll">
      <div className="pm-container">
        <PayrollClient members={members} tasks={tasks} />
      </div>
    </section>
  );
}
