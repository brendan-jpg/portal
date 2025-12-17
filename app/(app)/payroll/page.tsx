import SingleIntro from "@/components/single/SingleIntro";
import PayrollClient from "@/components/team/payroll/PayrollClient";
import { getTeamMembers } from "@/lib/team/queries";
import { getPayrollTasksForTeam } from "@/lib/team/payroll/queries";

export default async function PayrollPage() {
  const members = await getTeamMembers();
  const tasks = await getPayrollTasksForTeam(members);

  return (
    <section className="pm-section" data-entity="payroll">
      <div className="pm-container">
        <SingleIntro entity="base" title="Payroll" subtitle="Time + pay by team member" />
        <PayrollClient members={members} tasks={tasks} />
      </div>
    </section>
  );
}

