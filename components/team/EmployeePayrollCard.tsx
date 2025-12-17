import Link from "next/link";
import type { TeamMember } from "@/lib/team/types";

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function EmployeePayrollCard({
  member,
  rangeLabel,
  salaryPay,
  revSharePay,
}: {
  member: TeamMember;
  rangeLabel: string;

  // computed in PayrollClient (range-aware)
  salaryPay: number;
  revSharePay: number;
}) {
  const total = salaryPay + revSharePay;

  return (
    <section
      className="pm-card pm-inline-editor pm-contractor-card"
      data-user={member.auth_user_id ?? ""}
      data-salary={member.salary ?? ""}
      data-role={(member.role_name ?? "").toLowerCase()}
      data-rev-share={member.rev_share ?? ""}
    >
      <Link
        className="pm-with-icon"
        href={`/team/${member.id}`}
        style={{ marginBottom: "var(--pm-sec-pad-s)" }}
      >
        <span className="pm-icon-inline" aria-hidden="true">
          👥
        </span>

        <div className="pm-card-title">
          <span className="pm-fancy-text">Team</span>
          <br />
          {member.display_name ?? "Team member"}
        </div>
      </Link>

      {/* Employee band (matches screenshot layout intent) */}
      <div className="pm-data-label-row-1">
        <div />
        <div />
        <div />

        <div className="pm-date-range-display" style={{ display: "flex" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <div className="pm-label">Date range:</div>
            <span className="pm-employee-range">{rangeLabel}</span>
          </div>
          <div className="pm-sign" style={{ display: "flex" }}>
            <div style={{ fontWeight: 600, textAlign: "center" }}>X</div>
          </div>
        </div>

        <div className="pm-salary">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <div className="pm-label">Salary</div>
            <span className="pm-employee-salary-value">
              {fmtMoney(Number(member.salary ?? 0))}/yr
            </span>
          </div>
          <div className="pm-sign">
            <div style={{ fontWeight: 600, textAlign: "right" }}>+</div>
          </div>
        </div>

        <div className="pm-salary">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <div className="pm-label">Rev. share:</div>
            <span className="pm-employee-revshare-value">{fmtMoney(revSharePay)}</span>
          </div>
          <div className="pm-sign">
            <div style={{ fontWeight: 600, textAlign: "right" }}>=</div>
          </div>
        </div>

        <div className="pm-contractor-pay-summary">
          <div className="pm-label">Total pay:</div>
          <span className="pm-contractor-pay-value">{fmtMoney(total)}</span>
        </div>
      </div>
    </section>
  );
}
