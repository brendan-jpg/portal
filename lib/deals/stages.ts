export const DEAL_STAGES = [
  { key: 'discovery', label: 'Discovery' },
  { key: 'demo', label: 'Demo' },
  { key: 'negotiation', label: 'Negotiation' },
  { key: 'awaiting', label: 'Awaiting Signature' },
  { key: 'won', label: 'Closed Won' },
  { key: 'lost', label: 'Closed Lost' },
] as const;

export type DealStage = typeof DEAL_STAGES[number]['key'];

export const DEAL_STAGE_LABELS = Object.fromEntries(
  DEAL_STAGES.map(s => [s.key, s.label])
) as Record<DealStage, string>;
