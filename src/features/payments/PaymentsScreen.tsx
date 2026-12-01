import { router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGetInvoicesQuery } from "@/api/invoiceApi";
import type { Invoice, InvoiceTab } from "@/api/invoiceTypes";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import QueryState from "@/components/ui/QueryState";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { InvoiceStatusBadge, invoiceSubtitle, money, useOutstanding } from "./invoiceView";
import { CARD_PAYMENTS_ENABLED } from "./usePayInvoice";

const TABS: { label: string; tab?: InvoiceTab; empty: string }[] = [
  { label: "Outstanding", tab: "outstanding", empty: "You have no outstanding invoices" },
  { label: "Paid", tab: "paid", empty: "No paid invoices yet" },
  { label: "All", empty: "No invoices found" },
];

const PAGE = 20;
/** the backend caps `limit` at 100 */
const MAX_LIMIT = 100;

/** Port of feature/payments/payments_screen.dart (GET /invoices?tab=outstanding|paid, no tab = all). The backend takes one payment per invoice, so Pay opens the invoice that is due first. */
export default function PaymentsScreen() {
  const insets = useSafeAreaInsets();
  const [selectedTab, setSelectedTab] = useState(0);
  const [limit, setLimit] = useState(PAGE);
  const current = TABS[selectedTab];

  const list = useGetInvoicesQuery({ tab: current.tab, limit });
  const outstanding = useOutstanding();

  const items = list.data?.data ?? [];
  const total = list.data?.meta?.total ?? items.length;
  // counts.all is 0 only when the customer has no issued invoice at all
  const hasNoInvoices = (list.data?.meta?.counts?.all ?? outstanding.data?.meta?.counts?.all) === 0 && selectedTab !== 2;
  const emptyText = hasNoInvoices
    ? "No invoices yet. Your invoices will appear here once the office issues them."
    : current.empty;

  const refresh = () => {
    list.refetch();
    outstanding.refetch();
  };

  const selectTab = (i: number) => {
    setSelectedTab(i);
    setLimit(PAGE);
  };

  const onInvoiceTap = (invoice: Invoice) => {
    router.push({ pathname: "/(main)/invoice-details", params: { id: invoice._id } } as unknown as Href);
  };

  return (
    <ScrollView
      contentContainerStyle={{ paddingLeft: 16, paddingTop: insets.top + 16, paddingRight: 16, paddingBottom: 160 }}
      refreshControl={
        <RefreshControl
          refreshing={(list.isFetching || outstanding.isFetching) && !list.isLoading}
          onRefresh={refresh}
          tintColor={colors.primary}
        />
      }
    >
      <AppText weight="bold" cls="text-[28px] text-ink">
        Payments
      </AppText>
      <View style={tw`h-4`} />

      {/* Balance card */}
      <View style={tw`w-full p-[10px] bg-white rounded-[14px] border border-line`}>
        {outstanding.isLoading ? (
          <AppText weight="medium" cls="text-sm text-muted">
            Loading balance...
          </AppText>
        ) : outstanding.error ? (
          <QueryState error={outstanding.error} onRetry={outstanding.refetch} cls="py-2" />
        ) : (
          <>
            <AppText weight="bold" cls="text-[32px] text-ink">
              {money(outstanding.balance)}
            </AppText>
            <View style={tw`h-1`} />
            <AppText weight="medium" cls="text-sm text-muted">
              {outstanding.nextDue
                ? `Next payment due ${formatDayMonthYear(outstanding.nextDue)}`
                : "No payments due"}
            </AppText>
            {CARD_PAYMENTS_ENABLED && outstanding.next ? (
              <View style={tw`mt-3`}>
                <GradientButton
                  text={`Pay ${money(outstanding.next.total, outstanding.next.currency)}`}
                  onPress={() => onInvoiceTap(outstanding.next)}
                />
              </View>
            ) : null}
          </>
        )}
      </View>
      <View style={tw`h-4`} />

      {/* Tabs */}
      <View style={tw`p-1 bg-[#F0F1F3] rounded-[14px] border border-line flex-row`}>
        {TABS.map(({ label }, i) => {
          const selected = selectedTab === i;
          return (
            <Pressable key={label} onPress={() => selectTab(i)} style={tw`flex-1`}>
              <View
                style={[
                  tw`h-10 items-center justify-center`,
                  selected && tw`bg-white rounded-[10px]`,
                  selected && {
                    shadowColor: "#000",
                    shadowOpacity: 0.06,
                    shadowRadius: 1.5,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: 1,
                  },
                ]}
              >
                <AppText weight="bold" cls={`text-[13px] ${selected ? "text-ink" : "text-nav-muted"}`}>
                  {label}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={tw`h-3`} />

      {/* Invoice list */}
      <QueryState
        isLoading={list.isLoading}
        error={list.error}
        onRetry={list.refetch}
        isEmpty={items.length === 0}
        emptyText={emptyText}
        cls="pt-10 flex-none"
      >
        <View>
          {items.map((invoice) => (
            <View key={invoice._id} style={tw`pb-2`}>
              <InvoiceRow invoice={invoice} showStatus={current.tab === undefined || invoice.displayStatus === "OVERDUE"} onPress={() => onInvoiceTap(invoice)} />
            </View>
          ))}
          {items.length < total && limit < MAX_LIMIT ? (
            <Pressable onPress={() => setLimit((l) => Math.min(l + PAGE, MAX_LIMIT))} style={tw`pt-3 items-center`}>
              <AppText weight="semibold" cls="text-sm text-primary">
                Load more
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </QueryState>
    </ScrollView>
  );
}

function InvoiceRow({ invoice, showStatus, onPress }: { invoice: Invoice; showStatus: boolean; onPress: () => void }) {
  const open = invoice.status === "ISSUED";
  const dateLine =
    invoice.status === "PAID"
      ? `Paid ${formatDayMonthYear(invoice.paidAt)}`
      : open && invoice.dueAt
        ? `Due ${formatDayMonthYear(invoice.dueAt)}`
        : "";
  const partlyPaid = open && invoice.balanceDue > 0 && invoice.balanceDue < invoice.total;
  return (
    <Pressable onPress={onPress}>
      <View style={tw`p-[10px] bg-white rounded-xl border border-line flex-row items-center`}>
        <View style={tw`flex-1`}>
          <View style={tw`flex-row items-center`}>
            <AppText weight="bold" cls="text-sm text-ink" numberOfLines={1}>
              {`Invoice ${invoice.number}`}
            </AppText>
            {showStatus ? (
              <>
                <View style={tw`w-2`} />
                <InvoiceStatusBadge status={invoice.displayStatus} />
              </>
            ) : null}
          </View>
          <AppText weight="medium" cls="text-xs text-muted mt-1" numberOfLines={1}>
            {invoiceSubtitle(invoice)}
          </AppText>
          {dateLine ? (
            <AppText weight="medium" cls="text-xs text-placeholder mt-1">
              {dateLine}
            </AppText>
          ) : null}
        </View>
        <View style={tw`ml-2 items-end`}>
          <AppText weight="bold" cls="text-sm text-ink">
            {money(invoice.total, invoice.currency)}
          </AppText>
          {partlyPaid ? (
            <AppText weight="medium" cls="text-[11px] text-muted mt-0.5">
              {`${money(invoice.balanceDue, invoice.currency)} left`}
            </AppText>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
