import { router, type Href } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/api/notificationApi";
import { idOf, type NotificationItem } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import QueryState from "@/components/ui/QueryState";
import { getErrorMessage } from "@/lib/errors";
import { timeAgo } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg } from "@/lib/toast";
import SubScreen from "../components/SubScreen";

const PAGE = 20;
/** the backend caps `limit` at 100 */
const MAX_LIMIT = 100;

/** Screen a notification opens (backend `resourceType` strings); other types only get marked as read for now. */
const targetOf = (item: NotificationItem): Href | undefined => {
  if (!item.resourceId) return undefined;
  if (item.resourceType === "Quote") return `/(main)/quote-details?quoteId=${item.resourceId}` as Href;
  if (item.resourceType === "Contract") return `/(main)/contract-details?contractId=${item.resourceId}` as Href;
  if (item.resourceType === "WarrantyClaim") return `/(main)/warranty-claim?claimId=${item.resourceId}` as Href;
  return undefined;
};

/**
 * New screen (opened from the Home bell), built from the Documents list card and the Home "+ Add Pool" link style.
 * GET /notifications (paginated), tap = PATCH /:id/read, "Mark all as read" = POST /read-all.
 * A tap marks the row as read and opens the quote / contract / warranty claim it points to; other types are wired in later tasks.
 */
export default function NotificationsScreen() {
  const [limit, setLimit] = useState(PAGE);
  const { data, isLoading, isFetching, error, refetch } = useGetNotificationsQuery({ page: 1, limit });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAll, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation();

  const items = data?.data ?? [];
  const total = data?.meta?.total ?? items.length;
  const unread = data?.meta?.unread ?? 0;

  const onTap = async (item: NotificationItem) => {
    const target = targetOf(item);
    if (!item.readAt) {
      try {
        await markRead({ id: idOf(item) }).unwrap();
      } catch (e) {
        errorMsg("Error", getErrorMessage(e));
      }
    }
    if (target) router.push(target);
  };

  const onMarkAll = async () => {
    try {
      await markAll().unwrap();
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    }
  };

  return (
    <SubScreen title="Notifications">
      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        isEmpty={items.length === 0}
        emptyText="No notifications yet"
      >
        <FlatList
          data={items}
          keyExtractor={(item) => idOf(item)}
          contentContainerStyle={tw`px-4 pt-3 pb-6`}
          ItemSeparatorComponent={() => <View style={tw`h-2`} />}
          refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />}
          ListHeaderComponent={
            unread > 0 ? (
              <View style={tw`flex-row justify-end pb-2`}>
                <Pressable onPress={onMarkAll} disabled={markingAll}>
                  <AppText weight="semibold" cls="text-sm text-primary">
                    Mark all as read
                  </AppText>
                </Pressable>
              </View>
            ) : null
          }
          ListFooterComponent={
            items.length < total && limit < MAX_LIMIT ? (
              <Pressable onPress={() => setLimit((l) => Math.min(l + PAGE, MAX_LIMIT))} style={tw`pt-4 items-center`}>
                <AppText weight="semibold" cls="text-sm text-primary">
                  Load more
                </AppText>
              </Pressable>
            ) : null
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => onTap(item)} style={tw`p-[10px] bg-white rounded-xl border border-line flex-row items-center`}>
              <View style={tw`w-8 h-8 rounded-lg bg-primary-soft items-center justify-center`}>
                <FlutterIcon name="notifications-none" size={18} color={colors.primary} />
              </View>
              <View style={tw`flex-1 ml-[10px]`}>
                <AppText weight={item.readAt ? "semibold" : "bold"} cls="text-[13px] text-ink">
                  {item.title}
                </AppText>
                {item.body ? (
                  <AppText weight="medium" cls="text-[11px] text-muted mt-0.5">
                    {item.body}
                  </AppText>
                ) : null}
                <AppText weight="medium" cls="text-[11px] text-nav-muted mt-0.5">
                  {timeAgo(item.createdAt)}
                </AppText>
              </View>
              {item.readAt ? null : <View style={tw`w-2 h-2 ml-2 rounded-full bg-[#F44336]`} />}
            </Pressable>
          )}
        />
      </QueryState>
    </SubScreen>
  );
}
