"use client";

import { DEAL_STAGES, type DealStage } from "@/lib/deals/stages";
import type { DealRow } from "@/lib/deals/types";
import { formatMoney } from "@/lib/deals/types";
import { actionMoveDealStage } from "@/app/(app)/deals/actions";

export function DealCard({ deal }: { deal: DealRow }) {
  async function onStageChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as DealStage;

    const fd = new FormData();
    fd.set("dealId", deal.id);
    fd.set("stage", next);

    await actionMoveDealStage(fd);
  }

  return (
    <article className="pm-deal-card">
      <div className="pm-deal-card__top">
        <div className="pm-deal-card__name">{deal.name}</div>

        <select className="pm-deal-card__stage" value={deal.stage} onChange={onStageChange}>
          {DEAL_STAGES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {deal.value != null && <div className="pm-deal-card__value">{formatMoney(deal.value)}</div>}
    </article>
  );
}
