// components/deals/DealsColumn.tsx
import type { Deal } from "@/lib/deals/types";
import type { DealStage } from "@/lib/deals/stages";
import { getDealStageLabel } from "@/lib/deals/stages";
import DealTag from "./DealTag";

type Props = {
  stage: DealStage;
  deals: Deal[];
  onDealClick?: (deal: Deal) => void;
};

export default function DealsColumn({ stage, deals, onDealClick }: Props) {
  const title = getDealStageLabel(stage);

  return (
    <div className="pm-deals-col" data-stage={stage}>
      <div className="pm-deals-col__head">
        <div className="pm-deals-col__title">{title}</div>
        <div className="pm-deals-col__count">{deals.length}</div>
      </div>

      <div className="pm-deals-col__list">
        {deals.map((deal) => (
          <DealTag key={deal.id} deal={deal} onClick={onDealClick} />
        ))}
      </div>

      <div className="pm-deals-col__foot">
        <h3>$2,000/MRR</h3>
      </div>
    </div>
  );
}

