// components/deals/DealsColumn.tsx
"use client";

import * as React from "react";
import type { Deal } from "@/lib/deals/types";
import type { DealStage } from "@/lib/deals/stages";
import { getDealStageLabel } from "@/lib/deals/stages";
import DealTag from "./DealTag";

type Props = {
  stage: DealStage;
  deals: Deal[];
  onDealClick?: (deal: Deal) => void;
};

function toNum(v: unknown) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function fmtMrr(n: number) {
  // Match your DealTag style (no cents)
  const abs = Math.abs(n);
  const money = abs.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const signed = n < 0 ? `-${money}` : money;
  return `${signed}/m`;
}

export default function DealsColumn({ stage, deals, onDealClick }: Props) {
  const title = getDealStageLabel(stage);

  const mrr = React.useMemo(() => {
    return (deals ?? []).reduce((sum, d) => {
      // Treat budget as monthly MRR (coerce safely)
      return sum + toNum((d as any).budget ?? 0);
    }, 0);
  }, [deals]);

  return (
    <div className="deals-col" data-stage={stage}>
      <div className="deals-col__head">
        <div className="deals-col__title">{title}</div>
        <div className="deals-col__count">{deals.length}</div>
      </div>

      <div className="deals-col__list">
        {deals.map((deal) => (
          <DealTag key={deal.id} deal={deal} onClick={onDealClick} />
        ))}
      </div>

      <div className="deals-col__foot">
        <h3>{fmtMrr(mrr)}</h3>
      </div>
    </div>
  );
}
