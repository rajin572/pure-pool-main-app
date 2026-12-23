import { Fragment } from "react";
import { Pressable, View } from "react-native";
import type { ContractInstalment, ContractInvoiceRef } from "@/api/contractTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { money } from "@/features/quotes/quoteView";

/** "Paid in 6 payments: €500.00 when you sign, then 5 monthly payments of €100.00" */
export function planSummary(instalments: { amount: number }[] | undefined, currency?: string, first = "when you sign") {
  const list = instalments ?? [];
  if (list.length < 2) return "";
  const rest = list.slice(1);
  const monthly = rest.every((i) => i.amount === rest[0].amount) ? ` of ${money(rest[0].amount, currency)}` : "";
  return `Paid in ${list.length} payments: ${money(list[0].amount, currency)} ${first}, then ${rest.length} monthly payment${rest.length === 1 ? "" : "s"}${monthly}`;
}

/** "Payment 2 of 6" (empty when the invoice is not part of a plan) */
export const paymentOfText = (i: { instalmentNumber?: number; instalmentCount?: number }) =>
  i.instalmentNumber && i.instalmentCount ? `Payment ${i.instalmentNumber} of ${i.instalmentCount}` : "";

export type InstalmentState = "PAID" | "DUE" | "OVERDUE" | "UPCOMING" | "VOID";

const invoiceOf = (i: ContractInstalment): ContractInvoiceRef | null => (i.invoiceId && typeof i.invoiceId === "object" ? i.invoiceId : null);

/** Payment state from its invoice: no invoice yet = upcoming; an issued invoice past its due date = overdue. */
export function instalmentState(i: ContractInstalment, now = Date.now()): InstalmentState {
  const inv = invoiceOf(i);
  if (!inv) return "UPCOMING";
  if (inv.status === "PAID") return "PAID";
  if (inv.status === "VOID") return "VOID";
  const due = inv.dueAt ?? i.dueAt;
  return due && new Date(due).getTime() < now ? "OVERDUE" : "DUE";
}

const STATE_COLOR: Record<InstalmentState, string> = {
  PAID: colors.success,
  DUE: colors.warning,
  OVERDUE: colors.danger,
  UPCOMING: "#8C929C",
  VOID: "#8C929C",
};

/** Row title/subtitle pieces of one payment of a contract's plan. */
export function instalmentTexts(i: ContractInstalment, count: number) {
  const inv = invoiceOf(i);
  const state = instalmentState(i);
  const due = formatDayMonthYear(inv?.dueAt ?? i.dueAt);
  const subtitle =
    state === "PAID"
      ? `Paid ${formatDayMonthYear(inv?.paidAt)}`.trim()
      : state === "VOID"
        ? "This invoice was voided"
        : state === "DUE"
          ? inv?.number
            ? `Invoice ${inv.number}`
            : ""
          : due
            ? `Due ${due}`
            : i.number === 1
              ? "When you sign"
              : "After your first payment";
  const status =
    state === "PAID" ? "Paid" : state === "OVERDUE" ? "Overdue" : state === "DUE" ? (due ? `Due ${due}` : "Due") : state === "VOID" ? "Cancelled" : "Upcoming";
  return { title: `Payment ${i.number} of ${count}`, subtitle, status, state, invoiceId: inv?._id };
}

/** Status chip of a payment (solid colour, white text: same look as the other badges). */
export function InstalmentBadge({ text, state }: { text: string; state: InstalmentState }) {
  return (
    <View style={[tw`px-2 py-1 rounded-[20px]`, { backgroundColor: STATE_COLOR[state] }]}>
      <AppText weight="bold" cls="text-[11px] text-white">
        {text}
      </AppText>
    </View>
  );
}

/** Payment schedule of a contract; tapping an invoiced payment opens its invoice (where the card payment is). */
export function InstalmentSchedule({
  instalments,
  currency,
  onOpenInvoice,
}: {
  instalments: ContractInstalment[];
  currency?: string;
  onOpenInvoice: (invoiceId: string) => void;
}) {
  return (
    <View style={tw`bg-white rounded-[14px] border border-line`}>
      {instalments.map((i, idx) => {
        const t = instalmentTexts(i, instalments.length);
        const tappable = !!t.invoiceId && t.state !== "VOID";
        return (
          <Fragment key={i.number}>
            {idx > 0 ? <View style={tw`h-px bg-line`} /> : null}
            <Pressable
              disabled={!tappable}
              onPress={() => t.invoiceId && onOpenInvoice(t.invoiceId)}
              style={({ pressed }) => [tw`px-3 py-3 flex-row items-center`, pressed && tw`bg-black/5`]}
            >
              <View style={tw`flex-1`}>
                <View style={tw`flex-row items-center`}>
                  <AppText weight="bold" cls="text-[13px] text-ink">
                    {t.title}
                  </AppText>
                  <View style={tw`w-2`} />
                  <InstalmentBadge text={t.status} state={t.state} />
                </View>
                <AppText weight="medium" cls="text-xs text-muted mt-1">
                  {[`${i.percent}%`, t.subtitle].filter(Boolean).join(" · ")}
                </AppText>
              </View>
              <AppText weight="bold" cls="ml-2 text-sm text-ink">
                {money(i.amount, currency)}
              </AppText>
              {tappable ? <FlutterIcon name="chevron-right" size={20} color={colors.ink} style={tw`ml-1`} /> : null}
            </Pressable>
          </Fragment>
        );
      })}
    </View>
  );
}
