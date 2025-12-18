import Link from "next/link";
import type { TeamMember } from "@/lib/team/types";
import PmIcon from "@/components/ui/icons";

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
    <div
      className="pm-card pm-inline-editor pm-contractor-card"
      data-user={member.auth_user_id ?? ""}
      data-salary={member.salary ?? ""}
      data-role={(member.role_name ?? "").toLowerCase()}
      data-rev-share={member.rev_share ?? ""}
    >
      {/* Card title */}
      <div className="pm-card__row__1">
        <div className="pm-card__col__1">
          <div className="pm-card__title_icon_wrap">
            <div className="pm-card__icon">
              <PmIcon name="team" className="pm-icon" />

              <div className="pm-card__title">
                <span className="pm-card__title_kicker">Team</span>
                <span className="pm-card__title_value">
                  {member.display_name ?? "Team member"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>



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
    </div>
  );
}
