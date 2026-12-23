/** Quote contract types (backend `Quote` model, customer projection of `GET /quotes` and `GET /quotes/:id`). */

export type QuoteKind = "INSTALLATION" | "REPAIR" | "EXTRA" | "OTHER";
/** Draft states (`TO_PRICE`, `DRAFT`) are never returned to a customer. */
export type QuoteStatus = "SENT" | "ACCEPTED" | "DECLINED" | "EXPIRED" | "CANCELLED";
export type QuoteTab = "pending" | "accepted" | "past";

export type QuoteDeclineReason = "TOO_EXPENSIVE" | "ANOTHER_QUOTE" | "NOT_NEEDED_NOW" | "DISCUSS_FIRST" | "OTHER";

export interface QuoteLineItem {
  description: string;
  details?: string;
  quantity: number;
  unitPrice: number;
  /** Line discount; `total` is after it. */
  discountPercent?: number;
  discount?: number;
  total: number;
}

export interface QuoteTechnician {
  id: string;
  name: string;
  avatarUrl?: string | null;
  jobTitle?: string;
  area?: string;
}

/** Service terms the quote was sent with (detail only; null on quotes sent before terms existed). */
export interface QuoteTerms {
  version: string;
  clauses: { title: string; paragraphs: string[] }[];
}

export type PaymentPlan = "SINGLE" | "INSTALMENTS";

/** One payment of an instalment plan (quote). `amount` includes VAT, `net` does not. Payment 1 is 50 %, then 5 x 10 %. */
export interface QuoteInstalment {
  number: number;
  percent: number;
  amount: number;
  net: number;
}

export interface Quote {
  _id: string;
  id?: string;
  number?: string;
  kind: QuoteKind;
  status: QuoteStatus;
  title?: string;
  /** populated `{ _id, name }` (list and detail) */
  poolId?: { _id: string; name?: string } | string | null;
  items?: QuoteLineItem[];
  subtotal?: number;
  taxRate?: number;
  taxAmount?: number;
  total?: number;
  currency?: string;
  validUntil?: string;
  sentAt?: string;
  createdAt?: string;
  /** note written by the technician for the customer */
  customerNote?: string;
  /** message from the office, set when pricing */
  message?: string;
  photos?: string[];
  acceptedAt?: string;
  declinedAt?: string;
  declineReason?: QuoteDeclineReason;
  declineNote?: string;
  /** how the customer pays: once, or in 6 payments (instalments) */
  paymentPlan?: PaymentPlan;
  instalments?: QuoteInstalment[];
  signatureRequired?: boolean;
  repairBillingStatus?: string;
  contractId?: string;
  invoiceId?: string;
  /** The quote's invoice (detail endpoint): whether it is paid. */
  invoice?: { _id: string; number: string; status: string; total: number; dueAt?: string; paidAt?: string } | null;
  /** detail only */
  technician?: QuoteTechnician | null;
  /** detail only */
  terms?: QuoteTerms | null;
  /** days until `validUntil` (negative when past), null when no deadline */
  daysLeft: number | null;
}

/** `POST /quotes/:id/respond` → data */
export interface QuoteRespondResult {
  quote: Quote;
  contractId?: string;
  nextStep: "SIGN_CONTRACT" | "SIGN_REPAIR" | "PAY_INVOICE" | null;
}

export interface QuoteListQuery {
  tab: QuoteTab;
  page?: number;
  limit?: number;
}

/** strict body of `POST /quotes/:id/respond` */
export type QuoteRespondBody =
  | { accept: true; termsAccepted?: true }
  | { accept: false; reason?: QuoteDeclineReason; note?: string };
