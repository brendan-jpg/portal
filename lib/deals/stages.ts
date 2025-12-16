// lib/deals/stages.ts
export const DEAL_STAGES = [
  { key: "discovery", label: "Discovery" },
  { key: "demo", label: "Demo" },
  { key: "negotiation", label: "Negotiation" },
  { key: "awaiting", label: "Awaiting Signature" },
  { key: "won", label: "Won" },
  { key: "lost", label: "Lost" },
] as const;

export type DealStage = (typeof DEAL_STAGES)[number]["key"];

export const DEAL_STAGE_KEYS = DEAL_STAGES.map((s) => s.key) as DealStage[];

export function isDealStage(val: unknown): val is DealStage {
  return typeof val === "string" && (DEAL_STAGE_KEYS as readonly string[]).includes(val);
}

export function getDealStageLabel(stage: DealStage): string {
  return DEAL_STAGES.find((s) => s.key === stage)?.label ?? stage;
}
