import { useLocalSearchParams } from "expo-router";
import { Fragment } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetInvoiceQuery } from "@/api/invoiceApi";
import type { Invoice } from "@/api/invoiceTypes";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import PdfDownloadButton from "@/components/ui/PdfDownloadButton";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { InvoiceStatusBadge, money, planPaymentText, poolNameOf, TOTAL_CARD } from "./invoiceView";
import { CARD_PAYMENTS_ENABLED, usePayInvoice } from "./usePayInvoice";

/** Port of feature/payments/invoice_details_screen.dart (GET /invoices/:id, card payment of an ISSUED invoice). The PDF is downloaded and shared (GET /invoices/:id/pdf). */
export default function InvoiceDetailsScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const invoiceId = typeof params.id === "string" ? params.id : "";
  const { data, isLoading, isFetching, error, refetch } = useGetInvoiceQuery(invoiceId, { skip: !invoiceId });
  const invoice = data?.data;
  const { pay, paying, submittedId } = usePayInvoice();
  const payable = CARD_PAYMENTS_ENABLED && invoice?.status === "ISSUED";

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      {/* Header */}
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title={invoice?.number || "Invoice"} />
      </View>

      <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={!invoice} emptyText="Invoice not found">
        {invoice ? (
          <ScrollView
            style={tw`flex-1`}
            contentContainerStyle={tw`p-4 pb-8`}
            refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />}
          >
            <InvoiceBody invoice={invoice} />
            <PdfDownloadButton kind="invoice" id={invoice._id} name={invoice.number} />
          </ScrollView>
        ) : null}
      </QueryState>

      {invoice && payable ? (
        <View style={tw`px-4 pt-2 pb-4`}>
          {submittedId === invoice._id ? (
            <AppText weight="medium" cls="text-[13px] text-muted text-center">
              Payment sent. Waiting for confirmation, pull down to refresh.
            </AppText>
          ) : (
            <GradientButton
              height={48}
              text={paying ? "Please wait..." : `Pay ${money(invoice.total, invoice.currency)}`}
              onPress={() => pay(invoice._id, refetch)}
            />
          )}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function InvoiceBody({ invoice }: { invoice: Invoice }) {
  const card = TOTAL_CARD[invoice.displayStatus] ?? TOTAL_CARD.WAITING;
  const cur = invoice.currency;
  const pool = poolNameOf(invoice);
  const lines = invoice.lineItems ?? [];
  const payments = invoice.payments ?? [];

  const dateText =
    invoice.status === "PAID"
      ? `Paid ${formatDayMonthYear(invoice.paidAt)}`.trim()
      : invoice.status === "VOID"
        ? "This invoice was voided"
        : invoice.dueAt
          ? `Due ${formatDayMonthYear(invoice.dueAt)}${
              invoice.displayStatus === "OVERDUE" && invoice.daysLate
                ? ` · ${invoice.daysLate} day${invoice.daysLate === 1 ? "" : "s"} overdue`
                : ""
            }`
          : "";
  const partlyPaid = invoice.status === "ISSUED" && invoice.balanceDue > 0 && invoice.balanceDue < invoice.total;

  return (
    <>
      {/* Total amount card */}
      <View
        style={[
          tw`w-full py-4 px-3 items-center rounded-[14px] border`,
          { backgroundColor: card.bg, borderColor: card.border },
        ]}
      >
        <AppText weight="semibold" cls="text-[15px] text-body">
          TOTAL AMOUNT
        </AppText>
        <AppText weight="bold" cls="text-[34px] mt-1" style={{ color: card.amount }}>
          {money(invoice.total, cur)}
        </AppText>
        {dateText ? (
          <AppText weight="medium" cls="text-[15px] text-muted mt-1">
            {dateText}
          </AppText>
        ) : null}
        {partlyPaid ? (
          <AppText weight="medium" cls="text-[13px] text-muted mt-1">
            {`${money(invoice.balanceDue, cur)} still to pay`}
          </AppText>
        ) : null}
        <View style={tw`mt-2`}>
          <InvoiceStatusBadge status={invoice.displayStatus} />
        </View>
      </View>
      {planPaymentText(invoice) ? (
        <AppText weight="semibold" cls="text-[13px] text-body mt-3">
          {planPaymentText(invoice)}
        </AppText>
      ) : null}
      {pool ? (
        <AppText weight="medium" cls="text-[13px] text-muted mt-3">
          {`Pool: ${pool}`}
        </AppText>
      ) : null}
      <View style={tw`h-4`} />

      <AppText weight="bold" cls="text-base text-primary">
        Line Items
      </AppText>
      <View style={tw`h-1`} />

      {/* Line items */}
      <View style={tw`bg-white rounded-[14px] border border-line`}>
        {lines.map((item, i) => (
          <Fragment key={`${i}-${item.description}`}>
            <LineRow
              label={item.quantity > 1 ? `${item.description} × ${item.quantity}` : item.description}
              value={money(item.total, cur)}
            />
            <View style={tw`h-px bg-line`} />
          </Fragment>
        ))}
        <LineRow label="Subtotal (excl. VAT)" value={money(invoice.subtotal, cur)} />
        <View style={tw`h-px bg-line`} />
        <LineRow label="VAT" value={money(invoice.taxAmount, cur)} />
        <View style={tw`h-px bg-line`} />
        <LineRow label="Total" value={money(invoice.total, cur)} isTotal />
      </View>

      {payments.length > 0 ? (
        <>
          <View style={tw`h-4`} />
          <AppText weight="bold" cls="text-base text-primary">
            Payments
          </AppText>
          <View style={tw`h-1`} />
          <View style={tw`bg-white rounded-[14px] border border-line`}>
            {payments.map((p, i) => (
              <Fragment key={p._id}>
                {i > 0 ? <View style={tw`h-px bg-line`} /> : null}
                <LineRow
                  label={`${formatDayMonthYear(p.receivedAt)} · ${p.provider === "STRIPE" ? "Card" : "Received by the office"}`}
                  value={money(p.amount, p.currency ?? cur)}
                />
              </Fragment>
            ))}
          </View>
        </>
      ) : null}

      {invoice.notes ? (
        <>
          <View style={tw`h-4`} />
          <AppText weight="bold" cls="text-base text-primary">
            Notes
          </AppText>
          <View style={tw`h-1`} />
          <View style={tw`p-3 bg-white rounded-[14px] border border-line`}>
            <AppText weight="medium" cls="text-[13px] text-ink">
              {invoice.notes}
            </AppText>
          </View>
        </>
      ) : null}
    </>
  );
}

function LineRow({ label, value, isTotal = false }: { label: string; value: string; isTotal?: boolean }) {
  return (
    <View style={tw`px-3 py-3 flex-row items-center justify-between`}>
      <AppText weight="medium" cls="flex-1 text-[13px] text-ink">
        {label}
      </AppText>
      <AppText weight="bold" cls={`ml-2 ${isTotal ? "text-lg text-primary" : "text-sm text-ink"}`}>
        {value}
      </AppText>
    </View>
  );
}
