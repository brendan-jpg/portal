import type { DealStage } from "./stages";

export type DealRow = {
  id: string;
  name: string;
  stage: DealStage;
  value: number | null;
  created_at: string;
};

export function formatMoney(value: number | null) {
  if (value == null) return "";
  return `$${Number(value).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}
