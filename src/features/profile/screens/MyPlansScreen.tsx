import { Fragment } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useGetContractsQuery } from "@/api/contractApi";
import type { Contract } from "@/api/contractTypes";
import { useGetPlansQuery } from "@/api/catalogApi";
import { idOf } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import QueryState from "@/components/ui/QueryState";
import { openContract } from "@/features/contracts/ContractsScreen";
import ContractStatusBadge from "@/features/contracts/ContractStatusBadge";
import { currentContract, planName, planOf, poolOf, priceText, termText } from "@/features/contracts/contractView";
import { getErrorMessage, isPendingReview } from "@/lib/errors";
import { formatCurrency } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import SubScreen from "../components/SubScreen";
import { usePullRefresh } from "@/lib/pullRefresh";

/**
 * screen/my_plans_screen.dart was an empty header in the Flutter design; built in the app's card style.
 * "Your current plan" comes from GET /contracts, the list below from GET /plans.
 */
export default function MyPlansScreen() {
  const refreshControl = usePullRefresh();
  const plansQuery = useGetPlansQuery();
  const contractsQuery = useGetContractsQuery();
  const plans = plansQuery.data?.data ?? [];
  const current = currentContract(contractsQuery.data?.data);
  // a pending customer gets 403 on /contracts (and /plans): the backend message is shown below
  const pendingError = isPendingReview(contractsQuery.error) ? contractsQuery.error : undefined;
  const contractsError = contractsQuery.error && !pendingError ? contractsQuery.error : undefined;
  const refetch = () => {
    plansQuery.refetch();
    contractsQuery.refetch();
  };

  return (
    <SubScreen title="My Plans">
      <QueryState
        isLoading={plansQuery.isLoading || contractsQuery.isLoading}
        error={plansQuery.error ?? pendingError}
        onRetry={refetch}
        isEmpty={plans.length === 0 && !current}
        emptyText="No plans available"
      >
        <FlatList refreshControl={refreshControl}
          data={plans}
          keyExtractor={(p) => idOf(p)}
          contentContainerStyle={tw`px-4 pt-4 pb-6`}
          ItemSeparatorComponent={() => <View style={tw`h-2`} />}
          ListHeaderComponent={
            current ? (
              <Fragment>
                <AppText weight="bold" cls="text-base text-primary">
                  Your Current Plan
                </AppText>
                <View style={tw`h-1.5`} />
                <CurrentPlan contract={current} />
                {plans.length > 0 ? (
                  <>
                    <View style={tw`h-4`} />
                    <AppText weight="bold" cls="text-base text-primary">
                      Available Plans
                    </AppText>
                    <View style={tw`h-1.5`} />
                  </>
                ) : null}
              </Fragment>
            ) : null
          }
          renderItem={({ item }) => (
            <View style={tw`p-3 bg-white rounded-[14px] border border-line`}>
              <View style={tw`flex-row items-center`}>
                <View style={tw`w-8 h-8 rounded-lg bg-primary-soft items-center justify-center`}>
                  <FlutterIcon name="credit_card_outlined" size={18} color={colors.primary} />
                </View>
                <AppText weight="bold" cls="flex-1 ml-[10px] text-base text-ink" numberOfLines={1}>
                  {item.name}
                </AppText>
              </View>
              <View style={tw`h-2`} />
              <AppText weight="bold" cls="text-[28px] text-ink">
                {formatCurrency(item.annualPrice, item.currency ?? "EUR", "es-ES")}
                <AppText weight="medium" cls="text-sm text-muted">
                  {" / year"}
                </AppText>
              </AppText>
              <AppText weight="medium" cls="text-sm text-muted mt-1">
                {`${item.visitsPerYear} visits per year`}
              </AppText>
              {item.description ? (
                <AppText weight="medium" cls="text-[13px] text-body mt-2">
                  {item.description}
                </AppText>
              ) : null}
            </View>
          )}
          ListFooterComponent={
            contractsError ? (
              <AppText weight="medium" cls="text-sm text-muted text-center mt-4">
                {getErrorMessage(contractsError)}
              </AppText>
            ) : null
          }
        />
      </QueryState>
    </SubScreen>
  );
}

/** The customer's current contract: plan name, annual price, visits per year, status and term. */
function CurrentPlan({ contract: c }: { contract: Contract }) {
  const plan = planOf(c);
  const visits = c.visitsIncluded ?? plan?.visitsPerYear;
  const pool = poolOf(c)?.name;
  const term = termText(c);
  return (
    <Pressable
      onPress={() => openContract(c._id)}
      style={({ pressed }) => [tw`p-3 bg-white rounded-[14px] border border-primary`, pressed && tw`bg-black/5`]}
    >
      <View style={tw`flex-row items-center`}>
        <View style={tw`w-8 h-8 rounded-lg bg-primary-soft items-center justify-center`}>
          <FlutterIcon name="credit_card_outlined" size={18} color={colors.primary} />
        </View>
        <AppText weight="bold" cls="flex-1 ml-[10px] text-base text-ink" numberOfLines={1}>
          {planName(c)}
        </AppText>
        <ContractStatusBadge status={c.displayStatus ?? c.status} />
      </View>
      <View style={tw`h-2`} />
      <AppText weight="bold" cls="text-[28px] text-ink">
        {priceText(c)}
        <AppText weight="medium" cls="text-sm text-muted">
          {" / year"}
        </AppText>
      </AppText>
      {visits !== undefined ? (
        <AppText weight="medium" cls="text-sm text-muted mt-1">
          {`${visits} visits per year`}
        </AppText>
      ) : null}
      {pool ? (
        <AppText weight="medium" cls="text-[13px] text-body mt-2">
          {pool}
        </AppText>
      ) : null}
      {term ? (
        <AppText weight="medium" cls="text-xs text-placeholder mt-1">
          {term}
        </AppText>
      ) : null}
    </Pressable>
  );
}
