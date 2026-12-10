import { useCallback, useState } from "react";
import { RefreshControl } from "react-native";
import { baseApi, TAG_TYPES } from "@/api/baseApi";
import { useAppDispatch } from "@/store/hooks";
import tw, { colors } from "@/lib/tailwind";

const ALL_TAGS = baseApi.util.invalidateTags([...TAG_TYPES]);

/**
 * Pull-to-refresh for a whole screen. With a `refetch` it reloads that query; without one it
 * reloads every query on screen (invalidates all cache tags). Returns the element for `refreshControl`.
 */
export function usePullRefresh(refetch?: () => unknown) {
  const dispatch = useAppDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (refetch) await refetch();
      else {
        dispatch(ALL_TAGS);
        await new Promise((r) => setTimeout(r, 800));
      }
    } catch {
      // the screen shows its own error state
    } finally {
      setRefreshing(false);
    }
  }, [dispatch, refetch]);

  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={colors.primary}
      colors={[colors.primary]}
      progressBackgroundColor={tw.color("white")}
    />
  );
}
