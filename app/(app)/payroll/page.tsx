// app/(app)/payroll/page.tsx
import PayrollClient from "@/components/payroll/PayrollClient";
import { getPayrollTasksForTeam } from "@/lib/payroll/queries";
import { getTeamMembers } from "@/lib/team/queries";

export const dynamic = "force-dynamic";

export default async function PayrollPage() {
  const members = await getTeamMembers();
  const tasks = await getPayrollTasksForTeam(members);

  return <PayrollClient members={members} tasks={tasks} />;
}
