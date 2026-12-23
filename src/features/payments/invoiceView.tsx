import { View } from "react-native";
import { useGetInvoicesQuery } from "@/api/invoiceApi";
import type { Invoice, InvoiceDisplayStatus, InvoiceWhatFor } from "@/api/invoiceTypes";
import { AppText } from "@/components/ui/AppText";
import { paymentOfText } from "./instalmentView";
import tw from "@/lib/tailwind";

export { money } from "@/features/quotes/quoteView";

const WHAT_FOR_LABEL: Record<InvoiceWhatFor, string> = {
  YEARLY_PLAN: "Yearly plan",
  REPAIR: "Repair",
  EXTRA_WORK: "Extra work",
};

/** "Plan instalment" for a payment of an instalment plan, else "" */
export const invoiceKindLabel = (i: Invoice) => (i.kind === "INSTALMENT" ? "Plan instalment" : "");

/** "Plan instalment · Payment 2 of 6"; the first payment invoice (kind INSTALLATION / RENEWAL) only gets "Payment 1 of 6". */
export const planPaymentText = (i: Invoice) => [invoiceKindLabel(i), paymentOfText(i)].filter(Boolean).join(" · ");

/** Row subtitle: the first line item, else the invoice category (`whatFor` is an enum, not free text); plan payments say which one they are. */
export const invoiceSubtitle = (i: Invoice) =>
  [i.kind === "INSTALMENT" ? "" : i.lineItems?.[0]?.description || WHAT_FOR_LABEL[i.whatFor] || "", planPaymentText(i)]
    .filter(Boolean)
    .join(" · ");

export const poolNameOf = (i: Invoice) => (i.poolId && typeof i.poolId === "object" ? i.poolId.name : undefined);

const STATUS: Record<InvoiceDisplayStatus, { color: string; text: string }> = {
  WAITING: { color: "#EF9A3C", text: "Awaiting payment" },
  OVERDUE: { color: "#E5484D", text: "Overdue" },
  PAID: { color: "#22C55E", text: "Paid" },
  VOID: { color: "#8C929C", text: "Void" },
  DRAFT: { color: "#8C929C", text: "Draft" },
};

/** Colours of the "Total amount" card on the details screen, per status. */
export const TOTAL_CARD: Record<InvoiceDisplayStatus, { bg: string; border: string; amount: string }> = {
  WAITING: { bg: "#FAEFE6", border: "#F0A860", amount: "#EF9A3C" },
  OVERDUE: { bg: "#FBE9E9", border: "#E5484D", amount: "#E5484D" },
  PAID: { bg: "#E8F7EE", border: "#22C55E", amount: "#22C55E" },
  VOID: { bg: "#F0F1F3", border: "#8C929C", amount: "#8C929C" },
  DRAFT: { bg: "#F0F1F3", border: "#8C929C", amount: "#8C929C" },
};

/** Status chip in the style of the quotes / My requests badge. */
export function InvoiceStatusBadge({ status }: { status: InvoiceDisplayStatus }) {
  const { color, text } = STATUS[status] ?? { color: "#8C929C", text: status };
  return (
    <View style={[tw`px-2 py-1 rounded-[20px] flex-row items-center`, { backgroundColor: color }]}>
      <AppText weight="bold" cls="text-[11px] text-white">
        {text}
      </AppText>
    </View>
  );
}

/**
 * Open balance of the customer: the backend has no aggregate, so it is computed from the outstanding list
 * (sum of `balanceDue`, earliest `dueAt`). `partial` is true when more than the 100 fetched invoices are outstanding.
 */
export function useOutstanding() {
  const query = useGetInvoicesQuery({ tab: "outstanding", limit: 100 });
  const rows = query.data?.data ?? [];
  const balance = Math.round(rows.reduce((sum, i) => sum + (i.balanceDue || 0), 0) * 100) / 100;
  const dues = rows.map((i) => i.dueAt).filter((d): d is string => !!d);
  const nextDue = dues.length ? dues.reduce((a, b) => (new Date(a) <= new Date(b) ? a : b)) : undefined;
  // the payable invoice to offer first: earliest due date, undated ones last
  const next = rows
    .filter((i) => i.status === "ISSUED")
    .sort((a, b) => new Date(a.dueAt ?? "9999-12-31").getTime() - new Date(b.dueAt ?? "9999-12-31").getTime())[0];
  return { ...query, rows, next, balance, nextDue, partial: (query.data?.meta?.total ?? 0) > rows.length };
}
