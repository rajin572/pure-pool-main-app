import { router, type Href } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetInvoicesQuery } from "@/api/invoiceApi";
import type { Invoice } from "@/api/invoiceTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { invoiceSubtitle, money } from "./invoiceView";

const PAGE = 20;
/** the backend caps `limit` at 100 */
const MAX_LIMIT = 100;

/** Profile > Invoices: the paid invoices (GET /invoices?tab=paid), in the file-list row style. A row opens Invoice details; the PDF download is on Invoice details. */
export default function InvoicesScreen() {
  const [limit, setLimit] = useState(PAGE);
  const { data, isLoading, isFetching, error, refetch } = useGetInvoicesQuery({ tab: "paid", limit });
  const items = data?.data ?? [];
  const total = data?.meta?.total ?? items.length;

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title="Invoices" />
      </View>
      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        isEmpty={items.length === 0}
        emptyText="No paid invoices yet"
      >
        <FlatList
          data={items}
          style={tw`flex-1`}
          keyExtractor={(item) => item._id}
          contentContainerStyle={tw`px-4 pt-4 pb-6`}
          ItemSeparatorComponent={() => <View style={tw`h-2`} />}
          refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />}
          ListFooterComponent={
            items.length < total && limit < MAX_LIMIT ? (
              <Pressable onPress={() => setLimit((l) => Math.min(l + PAGE, MAX_LIMIT))} style={tw`pt-4 items-center`}>
                <AppText weight="semibold" cls="text-sm text-primary">
                  Load more
                </AppText>
              </Pressable>
            ) : null
          }
          renderItem={({ item }) => <Row invoice={item} />}
        />
      </QueryState>
    </SafeAreaView>
  );
}

function Row({ invoice }: { invoice: Invoice }) {
  const open = () =>
    router.push({ pathname: "/(main)/invoice-details", params: { id: invoice._id } } as unknown as Href);
  return (
    <Pressable onPress={open} style={tw`p-[10px] bg-white rounded-xl border border-line flex-row items-center`}>
      <View style={tw`w-8 h-8 rounded-lg bg-primary-soft items-center justify-center`}>
        <FlutterIcon name="description_outlined" size={18} color={colors.primary} />
      </View>
      <View style={tw`flex-1 ml-[10px]`}>
        <AppText weight="bold" cls="text-[13px] text-ink" numberOfLines={1}>
          {`Invoice ${invoice.number}`}
        </AppText>
        <AppText weight="medium" cls="text-[11px] text-muted mt-0.5" numberOfLines={1}>
          {[formatDayMonthYear(invoice.paidAt ?? invoice.issuedAt), invoiceSubtitle(invoice)].filter(Boolean).join(" · ")}
        </AppText>
      </View>
      <AppText weight="bold" cls="text-[13px] text-ink ml-2">
        {money(invoice.total, invoice.currency)}
      </AppText>
    </Pressable>
  );
}
