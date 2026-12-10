import { FlatList, Pressable, View } from "react-native";
import { useGetPoolsQuery } from "@/api/poolApi";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import tw, { colors } from "@/lib/tailwind";
import SubScreen from "../components/SubScreen";
import { go } from "../nav";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { usePullRefresh } from "@/lib/pullRefresh";

/** Port of screen/my_pools_screen.dart + controller/my_pools_controller.dart (GET /pools; opens a pool by its _id). */
export default function MyPoolsScreen() {
  const refreshControl = usePullRefresh();
  const { data, isLoading, error, refetch } = useGetPoolsQuery();
  const pools = data?.data ?? [];

  return (
    <SubScreen title="My Pools">
      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        isEmpty={pools.length === 0}
        emptyText="No pools yet"
      >
        <FlatList refreshControl={refreshControl}
          data={pools}
          keyExtractor={(pool) => pool._id}
          contentContainerStyle={tw`px-4 pt-4 pb-6`}
          ItemSeparatorComponent={() => <View style={tw`h-2`} />}
          renderItem={({ item: pool }) => (
            <Pressable
              onPress={() => go("/(main)/my-pool-detail", { poolId: pool._id })}
              style={({ pressed }) => [
                tw`px-3 py-[13px] bg-white rounded-xl border border-line flex-row items-center`,
                pressed && { opacity: 0.85 },
              ]}
            >
              <FlutterIcon name="lock-outline" size={18} color={colors.ink} />
              <AppText weight="semibold" cls="flex-1 ml-[10px] text-sm text-ink">
                {pool.name}
              </AppText>
              <FlutterIcon name="chevron-right" size={20} color={colors.ink} />
            </Pressable>
          )}
        />
      </QueryState>
    </SubScreen>
  );
}
