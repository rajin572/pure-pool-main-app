import { Fragment, useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import tw, { colors } from "@/lib/tailwind";
import { useGetVisitReportsQuery } from "@/api/visitReportApi";
import type { VisitReportRow } from "@/api/visitReportTypes";
import QueryState from "@/components/ui/QueryState";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { dateParts, openReport, reportDate, useRowSubtitle } from "./reportView";

interface HistoryGroup {
  header: string;
  items: VisitReportRow[];
}

/** Newest first, grouped by the month of the visit date ("MAY 2026"). */
function groupByMonth(rows: VisitReportRow[]): HistoryGroup[] {
  const sorted = rows
    .map((row) => ({ row, parts: dateParts(reportDate(row)) }))
    .sort((a, b) => (b.parts?.time ?? 0) - (a.parts?.time ?? 0));
  const groups: HistoryGroup[] = [];
  for (const { row, parts } of sorted) {
    const header = parts?.header ?? "";
    const last = groups[groups.length - 1];
    if (last && last.header === header) last.items.push(row);
    else groups.push({ header, items: [row] });
  }
  return groups;
}

/** Port of feature/history/history_screen.dart */
export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { data, isLoading, isFetching, error, refetch } = useGetVisitReportsQuery();
  const groups = useMemo(() => groupByMonth(data?.data ?? []), [data]);

  return (
    <ScrollView
      contentContainerStyle={{ paddingLeft: 16, paddingTop: insets.top + 16, paddingRight: 16, paddingBottom: 160 }}
      refreshControl={
        <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />
      }
    >
      <AppText weight="bold" cls="text-[28px] text-ink">
        History
      </AppText>
      <View style={tw`h-4`} />
      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        isEmpty={groups.length === 0}
        emptyText="No visit reports yet"
      >
        {groups.map((group, g) => (
          <Fragment key={group.header || g}>
            <View>
              {group.header ? (
                <>
                  <AppText weight="bold" cls="text-base text-primary">
                    {group.header}
                  </AppText>
                  <View style={tw`h-2`} />
                </>
              ) : null}
              <View style={tw`bg-white rounded-2xl border border-line overflow-hidden`}>
                {group.items.map((item, i) => (
                  <Fragment key={item.id}>
                    <HistoryRow item={item} onPress={() => openReport(item)} />
                    {i !== group.items.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
                  </Fragment>
                ))}
              </View>
            </View>
            <View style={tw`h-4`} />
          </Fragment>
        ))}
      </QueryState>
    </ScrollView>
  );
}

function HistoryRow({ item, onPress }: { item: VisitReportRow; onPress: () => void }) {
  const parts = dateParts(reportDate(item));
  const subtitle = useRowSubtitle(item);
  return (
    <Pressable onPress={onPress} android_ripple={{ color: "rgba(0,0,0,0.06)" }}>
      <View style={tw`px-3 py-[10px] flex-row`}>
        {/* Date */}
        <View style={tw`w-14 items-center justify-center`}>
          <AppText weight="bold" cls="text-base text-ink">
            {parts?.day ?? ""}
          </AppText>
          <AppText cls="text-xs text-muted">{parts?.month ?? ""}</AppText>
        </View>

        {/* Vertical divider */}
        <View style={tw`w-px mx-3 bg-line`} />

        {/* Title + subtitle */}
        <View style={tw`flex-1 justify-center`}>
          <AppText weight="bold" cls="text-sm text-ink">
            {item.poolName ?? "Visit report"}
          </AppText>
          {subtitle ? (
            <AppText weight="medium" cls="text-xs text-muted mt-[2px]">
              {subtitle}
            </AppText>
          ) : null}
        </View>

        <View style={tw`justify-center`}>
          <FlutterIcon name="chevron-right" size={20} color="#1B1C1C" />
        </View>
      </View>
    </Pressable>
  );
}
