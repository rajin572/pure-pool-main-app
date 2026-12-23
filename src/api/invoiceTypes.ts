/** Invoice contract types (backend `Invoice` model + `invoiceView()` in services/billing.service.js, customer projection). */

/** `DRAFT` invoices are never returned to a customer. */
export type InvoiceStatus = "DRAFT" | "ISSUED" | "PAID" | "VOID";
/** Computed by the backend: ISSUED becomes WAITING, or OVERDUE once `dueAt` has passed. */
export type InvoiceDisplayStatus = "WAITING" | "OVERDUE" | "PAID" | "VOID" | "DRAFT";
export type InvoiceKind = "INSTALLATION" | "REPAIR" | "REPAIR_DEPOSIT" | "REPAIR_BALANCE" | "EXTRA" | "RENEWAL" | "INSTALMENT" | "MANUAL";
/** Category of the invoice (an enum, not free text). */
export type InvoiceWhatFor = "YEARLY_PLAN" | "REPAIR" | "EXTRA_WORK";
/** `tab` values the customer app sends; no tab = every invoice (VOID included). */
export type InvoiceTab = "outstanding" | "paid";

export interface InvoiceLineItem {
  description: string;
  details?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface InvoiceEvent {
  type: string;
  at: string;
  note?: string;
}

/** `GET /invoices/:id` → `payments[]` (succeeded payments only) */
export interface InvoicePayment {
  _id: string;
  provider: "STRIPE" | "MANUAL";
  amount: number;
  currency?: string;
  receivedAt?: string;
}

export interface Invoice {
  _id: string;
  number: string;
  kind: InvoiceKind;
  status: InvoiceStatus;
  whatFor: InvoiceWhatFor;
  /** payment n of N of an instalment plan (also set on the first payment invoice: kind INSTALLATION or RENEWAL) */
  instalmentNumber?: number;
  instalmentCount?: number;
  displayStatus: InvoiceDisplayStatus;
  /** populated `{ _id, name }` (list and detail) */
  poolId?: { _id: string; name?: string } | string | null;
  lineItems?: InvoiceLineItem[];
  subtotal?: number;
  /** VAT amount; the invoice stores no rate (Q-32) */
  taxAmount?: number;
  total: number;
  /** total minus paidAmount while ISSUED, 0 otherwise */
  balanceDue: number;
  paidAmount?: number;
  currency?: string;
  issuedAt?: string;
  dueAt?: string;
  paidAt?: string;
  daysLate?: number;
  notes?: string;
  createdAt?: string;
  /** detail only */
  events?: InvoiceEvent[];
  payments?: InvoicePayment[];
}

export interface InvoiceListQuery {
  /** omit for "All" */
  tab?: InvoiceTab;
  page?: number;
  limit?: number;
}
