import { DealCardTag } from "./DealCardTag.tsx";
import type { Deal } from "@/lib/deals/types";

export function DealsColumn({
  stage,
  title,
  deals,
}: {
  stage: string;
  title: string;
  deals: Deal[];
}) {
  return (
    <div className="pm-kanban-col-body" data-stage={stage}>
      <div className="pm-kanban-col-head">
        <h2 className="pm-kanban-col-title">{title}</h2>
        <div className="pm-deal-results-summary">({deals.length})</div>
      </div>

      <div className="pm-deal-tag-loop">
        {deals.map((deal) => (
          <DealCardTag key={deal.id} deal={deal} />
        ))}
      </div>

      <div className="pm-deals-mrr-by-stage">
        {/* stage totals later */}
      </div>
    </div>
  );
}

