import { Href, router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";
import { useGetContractsQuery } from "@/api/contractApi";
import type { Contract } from "@/api/contractTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import QueryState from "@/components/ui/QueryState";
import SubScreen from "@/features/profile/components/SubScreen";
import tw, { colors } from "@/lib/tailwind";
import ContractStatusBadge from "./ContractStatusBadge";
import { daysLeftText, planName, poolOf, priceText, termText } from "./contractView";
import { usePullRefresh } from "@/lib/pullRefresh";

/** Route typed by `.expo/types`, which expo regenerates on the next start (the route file is new). */
export const openContract = (contractId: string) =>
  router.push(`/(main)/contract-details?contractId=${encodeURIComponent(contractId)}` as Href);

/** screen/contracts_screen.dart was an empty header in the Flutter design; built in the app's list-card style (GET /contracts). */
export default function ContractsScreen() {
  const refreshControl = usePullRefresh();
  const { data, isLoading, error, refetch } = useGetContractsQuery();
  const contracts = data?.data ?? [];

  return (
    <SubScreen title="Contracts">
      <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={contracts.length === 0} emptyText="No contracts yet">
        <FlatList refreshControl={refreshControl}
          data={contracts}
          keyExtractor={(c) => c._id}
          contentContainerStyle={tw`px-4 pt-4 pb-6`}
          ItemSeparatorComponent={() => <View style={tw`h-2.5`} />}
          renderItem={({ item }) => <ContractCard contract={item} onPress={() => openContract(item._id)} />}
        />
      </QueryState>
    </SubScreen>
  );
}

function ContractCard({ contract: c, onPress }: { contract: Contract; onPress: () => void }) {
  const pool = poolOf(c)?.name;
  const term = termText(c);
  const daysLeft = daysLeftText(c);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [tw`p-3 bg-white rounded-[14px] border border-line flex-row items-center`, pressed && tw`bg-black/5`]}
    >
      <View style={tw`flex-1`}>
        <View style={tw`flex-row items-center`}>
          <AppText weight="bold" cls="flex-shrink text-[13px] text-ink" numberOfLines={1}>
            {c.number ?? "Contract"}
          </AppText>
          <View style={tw`w-2`} />
          <ContractStatusBadge status={c.displayStatus ?? c.status} />
        </View>
        <View style={tw`h-1.5`} />
        <AppText weight="bold" cls="text-[15px] text-primary" numberOfLines={1}>
          {planName(c)}
        </AppText>
        {pool ? (
          <AppText weight="medium" cls="text-[13px] text-muted mt-1" numberOfLines={1}>
            {pool}
          </AppText>
        ) : null}
        {term ? (
          <AppText weight="medium" cls="text-xs text-placeholder mt-1.5">
            {daysLeft ? `${term} · ${daysLeft}` : term}
          </AppText>
        ) : null}
        <AppText weight="bold" cls="text-sm text-ink mt-1.5">
          {`${priceText(c)} / year`}
        </AppText>
      </View>
      <View style={tw`w-2`} />
      <FlutterIcon name="chevron-right" size={20} color={colors.ink} />
    </Pressable>
  );
}
