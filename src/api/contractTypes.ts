/** Contract types (backend models/sales.model.js `Contract`, services/sales.service.js `contractView`). */

export type ContractStatus = "DRAFT" | "AWAITING_SIGNATURE" | "SIGNED" | "ACTIVE" | "EXPIRED" | "CANCELLED";
/** `displayStatus` = `status`, except an ACTIVE contract close to its end is ENDING_SOON. */
export type ContractDisplayStatus = ContractStatus | "ENDING_SOON";
export type ContractKind = "INSTALLATION" | "RENEWAL" | "OTHER";

/** `planId` populated by `GET /contracts` (`name annualPrice visitsPerYear`); `GET /contracts/:id` returns the whole plan. */
export interface ContractPlan {
  _id: string;
  name: string;
  annualPrice: number;
  visitsPerYear: number;
  inclusions?: string[];
}

export interface ContractInvoiceRef {
  _id: string;
  number?: string;
  status?: string;
  total?: number;
  dueAt?: string;
  paidAt?: string;
}

/** One payment of the contract's plan. Due dates of payments 2..6 are set once payment 1 is paid; each is invoiced 7 days before it is due. */
export interface ContractInstalment {
  number: number;
  percent: number;
  /** includes VAT */
  amount: number;
  net: number;
  dueAt?: string;
  issuedAt?: string;
  /** populated once invoiced, else null */
  invoiceId?: ContractInvoiceRef | string | null;
}

/** `GET /contracts` row and `GET /contracts/:id` data (customer view). */
export interface Contract {
  _id: string;
  number?: string;
  kind: ContractKind;
  status: ContractStatus;
  displayStatus: ContractDisplayStatus;
  planId: ContractPlan | string | null;
  poolId: { _id: string; name?: string } | string | null;
  lockedPrice: number;
  currency?: string;
  visitsIncluded?: number;
  startsAt?: string;
  endsAt?: string;
  signerName?: string;
  signerTitle?: string;
  signedAt?: string;
  /** null while the contract has no end date */
  daysLeft: number | null;
  /** details call only */
  paymentPlan?: "SINGLE" | "INSTALMENTS";
  instalments?: ContractInstalment[];
  /** populated on the details call only */
  invoiceId?: ContractInvoiceRef | string | null;
}

/** `POST /contracts/:id/sign` body (backend `signContract` validator is strict). */
export interface SignContractBody {
  agree: true;
  signerName: string;
  signerTitle?: string;
}

/** `POST /contracts/:id/sign` -> `data` */
export interface SignContractResult {
  contract: Contract;
  invoice?: { _id: string; number?: string; total?: number } | null;
}
