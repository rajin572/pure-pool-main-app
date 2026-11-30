import { router, type Href } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetQuotesQuery } from "@/api/quoteApi";
import type { Quote, QuoteTab } from "@/api/quoteTypes";
import { idOf } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { daysLeftText, money, poolName, QuoteStatusBadge, quoteTitle } from "./quoteView";

const TABS: { key: QuoteTab; label: string; empty: string }[] = [
  { key: "pending", label: "Pending", empty: "No quotes waiting for your decision" },
  { key: "accepted", label: "Accepted", empty: "No accepted quotes yet" },
  { key: "past", label: "Past", empty: "No past quotes" },
];

const PAGE = 20;
/** the backend caps `limit` at 100 */
const MAX_LIMIT = 100;

/** New screen (GET /quotes?tab=): Payments tab bar + My requests list card. Opened from the Home "Quotes" quick action. */
export default function QuotesScreen() {
  const [tab, setTab] = useState<QuoteTab>("pending");
  const [limit, setLimit] = useState(PAGE);
  const { data, isLoading, isFetching, error, refetch } = useGetQuotesQuery({ tab, limit });

  const items = data?.data ?? [];
  const total = data?.meta?.total ?? items.length;
  const current = TABS.find((t) => t.key === tab) ?? TABS[0];

  const selectTab = (key: QuoteTab) => {
    setTab(key);
    setLimit(PAGE);
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`pt-3 px-4`}>
        <ScreenHeader title="Quotes" />
      </View>

      <View style={tw`px-4 pt-4`}>
        <View style={tw`p-1 bg-[#F0F1F3] rounded-[14px] border border-line flex-row`}>
          {TABS.map(({ key, label }) => {
            const selected = tab === key;
            return (
              <Pressable key={key} onPress={() => selectTab(key)} style={tw`flex-1`}>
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
      </View>

      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        isEmpty={items.length === 0}
        emptyText={current.empty}
      >
        <FlatList
          data={items}
          style={tw`flex-1`}
          keyExtractor={(item) => idOf(item)}
          contentContainerStyle={tw`pt-3 px-4 pb-6`}
          ItemSeparatorComponent={() => <View style={tw`h-2.5`} />}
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
          renderItem={({ item }) => <QuoteCard quote={item} />}
        />
      </QueryState>
    </SafeAreaView>
  );
}

function QuoteCard({ quote }: { quote: Quote }) {
  const open = () => router.push({ pathname: "/(main)/quote-details", params: { quoteId: idOf(quote) } } as unknown as Href);
  const pool = poolName(quote);
  const deadline = quote.status === "SENT" ? daysLeftText(quote.daysLeft) : "";
  return (
    <Pressable
      onPress={open}
      style={({ pressed }) => [tw`p-3 bg-white rounded-[14px] border border-line flex-row items-center`, pressed && tw`bg-black/5`]}
    >
      <View style={tw`flex-1`}>
        <View style={tw`flex-row items-center`}>
          <AppText weight="bold" cls="text-[13px] text-ink">
            {quote.number || "Quote"}
          </AppText>
          <View style={tw`w-2`} />
          <QuoteStatusBadge status={quote.status} />
        </View>
        <View style={tw`h-1.5`} />
        <AppText weight="bold" cls="text-[15px] text-primary" numberOfLines={1}>
          {quoteTitle(quote)}
        </AppText>
        {pool ? (
          <AppText weight="medium" cls="text-[13px] text-muted mt-1" numberOfLines={1}>
            {pool}
          </AppText>
        ) : null}
        <View style={tw`h-1.5`} />
        <AppText weight="medium" cls="text-xs text-placeholder">
          {[formatDayMonthYear(quote.sentAt ?? quote.createdAt), deadline].filter(Boolean).join(" · ")}
        </AppText>
      </View>
      <View style={tw`w-2`} />
      <View style={tw`items-end`}>
        <AppText weight="bold" cls="text-sm text-ink">
          {money(quote.total, quote.currency)}
        </AppText>
      </View>
      <FlutterIcon name="chevron-right" size={20} color={colors.ink} style={tw`ml-1`} />
    </Pressable>
  );
}
