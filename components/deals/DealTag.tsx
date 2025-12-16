import type { Deal } from "@/lib/deals/types";

function formatMoney(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

type Props = {
  deal: Deal;
  onClick?: (deal: Deal) => void;
};

export default function DealTag({ deal, onClick }: Props) {
  return (
    <div
      className="pm-deal-tag"
      data-stage={deal.stage ?? ""}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick ? () => onClick(deal) : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter") onClick(deal);
              if (e.key === " ") {
                e.preventDefault();
                onClick(deal);
              }
            }
          : undefined
      }
    >
      <div className="pm-deal-tag__name">
        {deal.company_name || "Untitled Deal"}
      </div>

      <div className="pm-deal-tag__value">
        {formatMoney(deal.budget ?? null)}
      </div>
    </div>
  );
}
