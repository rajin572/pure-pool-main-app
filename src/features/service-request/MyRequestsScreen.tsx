import { router, type Href } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetServiceRequestsQuery } from "@/api/serviceRequestApi";
import type { ServiceRequest } from "@/api/serviceRequestTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { RequestStatusBadge, requestTitle } from "./requestView";

const PAGE = 20;
/** the backend caps `limit` at 100 */
const MAX_LIMIT = 100;

/** Port of service_request/my_requests_screen.dart: `GET /service-requests` (no tabs in the design), tap opens the request detail. */
export default function MyRequestsScreen() {
  const [limit, setLimit] = useState(PAGE);
  const { data, isLoading, isFetching, error, refetch } = useGetServiceRequestsQuery({ limit });
  const items = data?.data ?? [];
  const total = data?.meta?.total ?? items.length;

  const onRequestTap = (item: ServiceRequest) =>
    router.push({ pathname: "/(main)/request-details", params: { requestId: item._id } } as unknown as Href);

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`pt-3 px-4`}>
        <ScreenHeader title="My Requests" />
      </View>
      <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={items.length === 0} emptyText="No requests yet">
        <FlatList
          data={items}
          style={tw`flex-1`}
          contentContainerStyle={tw`pt-4 px-4 pb-6`}
          ItemSeparatorComponent={() => <View style={tw`h-2.5`} />}
          keyExtractor={(item) => item._id}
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
          renderItem={({ item }) => <RequestCard item={item} onPress={() => onRequestTap(item)} />}
        />
      </QueryState>
    </SafeAreaView>
  );
}

function RequestCard({ item, onPress }: { item: ServiceRequest; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [tw`p-3 bg-white rounded-[14px] border border-line flex-row items-center`, pressed && tw`bg-black/5`]}
    >
      <View style={tw`flex-1`}>
        <View style={tw`flex-row items-center`}>
          <AppText weight="bold" cls="text-[13px] text-ink">
            {item.number}
          </AppText>
          <View style={tw`w-2`} />
          <RequestStatusBadge status={item.customerStatus} />
        </View>
        <View style={tw`h-1.5`} />
        <AppText weight="bold" cls="text-[15px] text-primary">
          {requestTitle(item)}
        </AppText>
        <View style={tw`h-1`} />
        <AppText weight="medium" cls="text-[13px] text-muted" numberOfLines={1}>
          {item.description}
        </AppText>
        <View style={tw`h-1.5`} />
        <AppText weight="medium" cls="text-xs text-placeholder">
          {formatDayMonthYear(item.createdAt)}
        </AppText>
      </View>
      <View style={tw`w-2`} />
      <FlutterIcon name="chevron-right" size={20} color={colors.ink} />
    </Pressable>
  );
}
