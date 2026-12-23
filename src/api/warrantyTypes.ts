/** Warranty claims (backend models + services/warranty.service.js). Dates are UTC ISO. */

export type WarrantyClaimStatus = "OPEN" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "RESOLVED";
export type WarrantyClaimTab = "open" | "closed";

export interface WarrantyClaimEvent {
  type: string;
  status?: WarrantyClaimStatus;
  at: string;
  /** populated `name role` on the detail call */
  by?: { _id?: string; name?: string; role?: string } | null;
  note?: string;
}

/** `GET /warranty-claims` row, `GET /warranty-claims/:id` data and the `POST` result (customer view). */
export interface WarrantyClaim {
  _id: string;
  /** "WAR-2026-0001" */
  number: string;
  /** list and detail: populated `{ _id, name }`; the create result has the plain id */
  poolId?: { _id: string; name?: string } | string | null;
  /** detail: the machine record (null for a machine that is not listed); list and create: the plain id or null */
  equipmentId?: { _id: string; type?: string; brand?: string; model?: string } | string | null;
  /** machine name ("Pump · Hayward") */
  machine: string;
  model?: string;
  serialNumber?: string;
  installedAt?: string;
  warrantyEndsAt?: string;
  /** true in warranty, false expired, null unknown */
  withinWarranty: boolean | null;
  description: string;
  photos?: string[];
  status: WarrantyClaimStatus;
  resolution?: string;
  resolvedAt?: string;
  createdAt: string;
  /** detail only */
  events?: WarrantyClaimEvent[];
}

export interface WarrantyClaimListQuery {
  tab?: WarrantyClaimTab;
  poolId?: string;
  page?: number;
  limit?: number;
}

/** `POST /warranty-claims` body (strict). Either `equipmentId` or the free-text `machine`. */
export interface CreateWarrantyClaimBody {
  poolId: string;
  equipmentId?: string;
  machine?: string;
  model?: string;
  serialNumber?: string;
  description: string;
  photos?: string[];
}
