import { go } from "@/features/profile/nav";

export const openWarranty = (poolId?: string) => go("/(main)/warranty", poolId ? { poolId } : undefined);
export const openClaim = (claimId: string) => go("/(main)/warranty-claim", { claimId });
/** Report form: with `equipmentId` it is that machine; without it the customer names the machine. */
export const reportFault = (poolId?: string, equipmentId?: string) =>
  go("/(main)/warranty-report", { ...(poolId ? { poolId } : {}), ...(equipmentId ? { equipmentId } : {}) });
