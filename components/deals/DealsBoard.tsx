import { DealsColumn } from "./DealsColumn";
import type { Deal } from "@/lib/deals/types";

const STAGES = [
  { key: "discovery", label: "Discovery" },
  { key: "demo", label: "Demo" },
  { key: "negotiation", label: "Negotiation" },
  { key: "awaiting", label: "Awaiting Signature" },
  { key: "won", label: "Closed Won" },
  { key: "lost", label: "Closed Lost" },
];

export function DealsBoard({ deals }: { deals: Deal[] }) {
  return (
    <section className="pm-deals-board">
      <div className="pm-kanban-grid">
        {STAGES.map((stage) => (
          <DealsColumn
            key={stage.key}
            stage={stage.key}
            title={stage.label}
            deals={deals.filter((d) => d.stage === stage.key)}
          />
        ))}
      </div>
    </section>
  );
}
