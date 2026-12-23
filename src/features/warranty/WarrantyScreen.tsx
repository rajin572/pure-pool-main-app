import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetPoolEquipmentQuery, useGetPoolsQuery } from "@/api/poolApi";
import type { PoolEquipment } from "@/api/types";
import { useGetWarrantyClaimsQuery } from "@/api/warrantyApi";
import type { WarrantyClaim, WarrantyClaimTab } from "@/api/warrantyTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { installedEquipment } from "@/features/pools/poolView";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { openClaim, reportFault } from "./warrantyNav";
import { claimPoolName, ClaimStatusBadge, PoolChips, Segmented, WarrantyChip } from "./warrantyView";

const PAGE = 20;
/** the backend caps `limit` at 100 */
const MAX_LIMIT = 100;

/** New screen (no Flutter design): the customer's machines with their warranty, "Report a fault", and the list of their claims. */
export default function WarrantyScreen() {
  const { poolId } = useLocalSearchParams<{ poolId?: string }>();
  const [tab, setTab] = useState(0);

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title="Warranty" />
      </View>
      <View style={tw`px-4 pt-4`}>
        <Segmented options={["My machines", "My claims"]} selected={tab} onSelect={setTab} />
      </View>
      {tab === 0 ? <Machines initialPoolId={poolId} /> : <Claims />}
    </SafeAreaView>
  );
}

// ─── Machines ─────────────────────────────────────────────────

function Machines({ initialPoolId }: { initialPoolId?: string }) {
  const pools = useGetPoolsQuery();
  const list = pools.data?.data ?? [];
  const [pickedId, setPickedId] = useState<string | undefined>(initialPoolId);
  const pool = list.find((p) => p._id === pickedId) ?? list[0];
  const equipment = useGetPoolEquipmentQuery(pool?._id ?? "", { skip: !pool });
  const machines = installedEquipment(equipment.data?.data ?? []);

  const refresh = () => {
    pools.refetch();
    if (pool) equipment.refetch();
  };

  return (
    <QueryState
      isLoading={pools.isLoading}
      error={pools.error}
      onRetry={pools.refetch}
      isEmpty={list.length === 0}
      emptyText="You have no pool yet. Your machines appear here once your pool is set up."
    >
      <ScrollView
        style={tw`flex-1`}
        contentContainerStyle={tw`p-4 pb-8`}
        refreshControl={<RefreshControl refreshing={equipment.isFetching && !equipment.isLoading} onRefresh={refresh} tintColor={colors.primary} />}
      >
        {list.length > 1 ? <PoolChips pools={list} selectedId={pool?._id} onSelect={setPickedId} /> : null}
        <QueryState
          isLoading={equipment.isLoading}
          error={equipment.error}
          onRetry={equipment.refetch}
          isEmpty={machines.length === 0}
          emptyText="No machines recorded yet. The machines of your plan appear here after your first payment."
          cls="flex-none py-10"
        >
          {machines.map((m) => (
            <MachineCard key={m._id} machine={m} poolId={pool?._id} />
          ))}
        </QueryState>
        <View style={tw`mt-1 p-3 bg-white rounded-[14px] border border-line`}>
          <AppText weight="bold" cls="text-sm text-ink">
            Machine not listed?
          </AppText>
          <AppText weight="medium" cls="text-xs text-muted mt-1">
            Tell us which machine has a fault and we will check it for you.
          </AppText>
          <ReportButton text="Report a fault" onPress={() => reportFault(pool?._id)} />
        </View>
      </ScrollView>
    </QueryState>
  );
}

function ReportButton({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [tw`mt-3 h-11 rounded-[10px] border border-primary bg-white flex-row items-center justify-center`, pressed && tw`bg-black/5`]}
    >
      <FlutterIcon name="build_outlined" size={16} color={colors.primary} />
      <AppText weight="bold" cls="ml-2 text-[13px] text-primary">
        {text}
      </AppText>
    </Pressable>
  );
}

function MachineCard({ machine: m, poolId }: { machine: PoolEquipment; poolId?: string }) {
  const within = m.warrantyStatus === "VALID" ? true : m.warrantyStatus === "EXPIRED" ? false : null;
  const installed = formatDayMonthYear(m.installedAt);
  const missingDetails = !m.model && !m.serialNumber;
  return (
    <View style={tw`mb-3 p-3 bg-white rounded-[14px] border border-line`}>
      <AppText weight="bold" cls="text-[15px] text-ink">
        {m.type}
      </AppText>
      {m.brand || m.model ? (
        <AppText weight="medium" cls="text-xs text-muted mt-0.5">
          {[m.brand, m.model].filter(Boolean).join(" ")}
        </AppText>
      ) : null}
      {m.serialNumber ? (
        <AppText weight="medium" cls="text-xs text-muted mt-0.5">
          {`Serial number ${m.serialNumber}`}
        </AppText>
      ) : null}
      {missingDetails ? (
        <AppText weight="medium" cls="text-xs text-placeholder mt-0.5">
          Model and serial number are added when your machine is installed.
        </AppText>
      ) : null}
      {installed ? (
        <AppText weight="medium" cls="text-xs text-placeholder mt-0.5">
          {`Installed ${installed}`}
        </AppText>
      ) : null}
      <View style={tw`mt-2 flex-row items-center`}>
        <WarrantyChip within={within} endsAt={m.warrantyEndsAt} />
        {m.status === "REPAIR_NEEDED" ? (
          <AppText weight="bold" cls="ml-2 text-[11px] text-warning">
            Fault reported
          </AppText>
        ) : null}
      </View>
      <ReportButton text="Report a fault" onPress={() => reportFault(poolId, m._id)} />
    </View>
  );
}

// ─── Claims ───────────────────────────────────────────────────

const CLAIM_TABS: { label: string; tab: WarrantyClaimTab; empty: string }[] = [
  { label: "Open", tab: "open", empty: "You have no open claims" },
  { label: "Closed", tab: "closed", empty: "No closed claims yet" },
];

function Claims() {
  const [sub, setSub] = useState(0);
  const [limit, setLimit] = useState(PAGE);
  const current = CLAIM_TABS[sub];
  const { data, isLoading, isFetching, error, refetch } = useGetWarrantyClaimsQuery({ tab: current.tab, limit });
  const items = data?.data ?? [];
  const total = data?.meta?.total ?? items.length;

  return (
    <ScrollView
      style={tw`flex-1`}
      contentContainerStyle={tw`p-4 pb-8`}
      refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />}
    >
      <Segmented
        options={CLAIM_TABS.map((t) => t.label)}
        selected={sub}
        onSelect={(i) => {
          setSub(i);
          setLimit(PAGE);
        }}
      />
      <View style={tw`h-3`} />
      <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={items.length === 0} emptyText={current.empty} cls="flex-none pt-10">
        {items.map((c) => (
          <ClaimCard key={c._id} claim={c} />
        ))}
        {items.length < total && limit < MAX_LIMIT ? (
          <Pressable onPress={() => setLimit((l) => Math.min(l + PAGE, MAX_LIMIT))} style={tw`pt-2 items-center`}>
            <AppText weight="semibold" cls="text-sm text-primary">
              Load more
            </AppText>
          </Pressable>
        ) : null}
      </QueryState>
    </ScrollView>
  );
}

function ClaimCard({ claim }: { claim: WarrantyClaim }) {
  const pool = claimPoolName(claim);
  return (
    <Pressable
      onPress={() => openClaim(claim._id)}
      style={({ pressed }) => [tw`mb-2.5 p-3 bg-white rounded-[14px] border border-line flex-row items-center`, pressed && tw`bg-black/5`]}
    >
      <View style={tw`flex-1`}>
        <View style={tw`flex-row items-center`}>
          <AppText weight="bold" cls="flex-shrink text-[13px] text-ink" numberOfLines={1}>
            {claim.number}
          </AppText>
          <View style={tw`w-2`} />
          <ClaimStatusBadge status={claim.status} />
        </View>
        <AppText weight="bold" cls="text-[15px] text-primary mt-1.5" numberOfLines={1}>
          {claim.machine}
        </AppText>
        {pool ? (
          <AppText weight="medium" cls="text-xs text-muted mt-0.5" numberOfLines={1}>
            {pool}
          </AppText>
        ) : null}
        <AppText weight="medium" cls="text-[13px] text-muted mt-1" numberOfLines={1}>
          {claim.description}
        </AppText>
        <AppText weight="medium" cls="text-xs text-placeholder mt-1.5">
          {formatDayMonthYear(claim.createdAt)}
        </AppText>
      </View>
      <View style={tw`w-2`} />
      <FlutterIcon name="chevron-right" size={20} color={colors.ink} />
    </Pressable>
  );
}
