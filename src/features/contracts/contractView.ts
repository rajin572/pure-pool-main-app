import type { Contract, ContractDisplayStatus, ContractPlan, ContractStatus } from "@/api/contractTypes";
import { formatCurrency, formatDayMonthYear } from "@/lib/format";

/** Populated plan of a contract (null when the plan was removed or only an id came back). */
export const planOf = (c: Contract): ContractPlan | null => (c.planId && typeof c.planId === "object" ? c.planId : null);

export const planName = (c: Contract) => planOf(c)?.name ?? "Maintenance plan";

export const poolOf = (c: Contract): { _id: string; name?: string } | null =>
  c.poolId && typeof c.poolId === "object" ? c.poolId : null;

/** Id of the pool a contract belongs to (populated or plain). */
export const poolIdOf = (c: Contract): string | undefined => (typeof c.poolId === "string" ? c.poolId : c.poolId?._id);

export const priceText = (c: Contract) => formatCurrency(c.lockedPrice, c.currency ?? "EUR", "es-ES");

/** Status chip: solid colour + white text, same look as the request status badge. */
export const STATUS_BADGE: Record<ContractDisplayStatus, { color: string; text: string }> = {
  DRAFT: { color: "#8C929C", text: "Draft" },
  AWAITING_SIGNATURE: { color: "#EF9A3C", text: "Awaiting your signature" },
  SIGNED: { color: "#21B8E0", text: "Signed" },
  ACTIVE: { color: "#22C55E", text: "Active" },
  ENDING_SOON: { color: "#EF9A3C", text: "Ending soon" },
  EXPIRED: { color: "#E5484D", text: "Expired" },
  CANCELLED: { color: "#E5484D", text: "Cancelled" },
};

/** "15 Nov 2024 - 14 Nov 2025", or only the dates that exist. */
export const termText = (c: Contract) => {
  const from = formatDayMonthYear(c.startsAt);
  const to = formatDayMonthYear(c.endsAt);
  if (from && to) return `${from} - ${to}`;
  return from || to || "";
};

export const daysLeftText = (c: Contract) => {
  if (c.daysLeft === null || c.daysLeft === undefined) return "";
  if (!["ACTIVE", "SIGNED"].includes(c.status)) return "";
  if (c.daysLeft < 0) return "Ended";
  return c.daysLeft === 1 ? "1 day left" : `${c.daysLeft} days left`;
};

/** In-progress contracts rank by how far along they are; closed ones are never "current". */
const RANK: Partial<Record<ContractStatus, number>> = { ACTIVE: 3, SIGNED: 2, AWAITING_SIGNATURE: 1 };

/** The contract that is "current" for a list (the backend returns newest first): ACTIVE, else SIGNED, else awaiting signature. */
export function currentContract(list: Contract[] | undefined, poolId?: string): Contract | undefined {
  let best: Contract | undefined;
  for (const c of list ?? []) {
    if (poolId && poolIdOf(c) !== poolId) continue;
    const rank = RANK[c.status] ?? 0;
    if (rank > 0 && rank > (RANK[best?.status as ContractStatus] ?? 0)) best = c;
  }
  return best;
}

/** First ACTIVE contract (profile "Since <year>" line). */
export const activeContract = (list: Contract[] | undefined) => list?.find((c) => c.status === "ACTIVE");
