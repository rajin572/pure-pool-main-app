import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Fragment, useState } from "react";
import { LayoutChangeEvent, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGetContractsQuery } from "@/api/contractApi";
import type { Contract } from "@/api/contractTypes";
import { useGetPoolEquipmentQuery, useGetPoolQuery, useGetPoolWaterQuery } from "@/api/poolApi";
import type { PoolDetails, PoolEquipment, PoolWater } from "@/api/types";
import { idOf } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import QueryState from "@/components/ui/QueryState";
import { assetUrl } from "@/lib/asset";
import tw, { colors } from "@/lib/tailwind";
import {
  ChemistryReading,
  chartDate,
  dimensionsText,
  formatAddress,
  installedEquipment,
  OVERALL,
  poolPhoto,
  poolTypeText,
  surfaceTypeText,
  toChemistryReading,
  volumeText,
  warrantyBadge,
  WATER_KEYS,
  WATER_META,
  waterTypeText,
} from "@/features/pools/poolView";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { openContract } from "@/features/contracts/ContractsScreen";
import { currentContract, planName } from "@/features/contracts/contractView";
import { formatDayMonthYear } from "@/lib/format";
import { usePullRefresh } from "@/lib/pullRefresh";
import { Previewable } from "@/components/ui/ImageViewer";
import { openWarranty } from "@/features/warranty/warrantyNav";

const GREEN = colors.success;

const cardCls = "bg-white rounded-[14px] border border-line";

/** Port of feature/homepage/pool_detail_screen.dart + PoolDetailController. Opened with `?poolId=` (pool `_id`). */
export default function PoolDetailScreen() {
  const refreshControl = usePullRefresh();
  const { poolId } = useLocalSearchParams<{ poolId?: string }>();
  const id = poolId ?? "";
  const pool = useGetPoolQuery(id, { skip: !id });
  const water = useGetPoolWaterQuery(id, { skip: !id });
  const equipment = useGetPoolEquipmentQuery(id, { skip: !id });
  // the plan row shows only when this pool has a contract (hidden on any error, e.g. 403 for a pending customer)
  const contracts = useGetContractsQuery();
  const contract = contracts.error || !id ? undefined : currentContract(contracts.data?.data, id);
  const details = pool.data?.data;
  const w = water.data?.data;
  const installed = installedEquipment(equipment.data?.data ?? []);

  return (
    <View style={tw`flex-1 bg-screen`}>
      <StatusBar style="light" />
      <ScrollView refreshControl={refreshControl} showsVerticalScrollIndicator={false}>
        <PoolImage uri={assetUrl(poolPhoto(details?.pool.photos))} />
        <View style={tw`pt-4 px-4 pb-6`}>
          <QueryState isLoading={pool.isLoading} error={pool.error} onRetry={pool.refetch} isEmpty={!id || !details} emptyText="Pool not found">
            <QueryState isLoading={water.isLoading} error={water.error} onRetry={water.refetch}>
              {w ? (
                <>
                  <Status overall={w.overall} />
                  {w.overall !== "NO_DATA" ? (
                    <>
                      <View style={tw`h-4`} />
                      <SectionTitle text="Water Chemistry Details" />
                      <View style={tw`h-1.5`} />
                      <Chemistry water={w} />
                      <View style={tw`h-4`} />
                      <SectionTitle text="Chemistry History" />
                      <View style={tw`h-1.5`} />
                      <HistoryCard water={w} />
                    </>
                  ) : null}
                </>
              ) : null}
            </QueryState>
            {details ? (
              <>
                <View style={tw`h-4`} />
                <SectionTitle text="Specifications" />
                <View style={tw`h-1.5`} />
                <Specifications details={details} />
              </>
            ) : null}
            <View style={tw`h-4`} />
            <SectionTitle text="Installed Equipment" />
            <View style={tw`h-1.5`} />
            <QueryState
              isLoading={equipment.isLoading}
              error={equipment.error}
              onRetry={equipment.refetch}
              isEmpty={installed.length === 0}
              emptyText="No equipment recorded yet"
              cls="py-4"
            >
              <Equipment items={installed} />
            </QueryState>
            <Pressable onPress={() => openWarranty(id)} style={tw`pt-2 items-center`}>
              <AppText weight="bold" cls="text-[13px] text-primary">
                Warranty and fault reports
              </AppText>
            </Pressable>
            {contract ? (
              <>
                <View style={tw`h-4`} />
                <SectionTitle text="Maintenance Contact" />
                <View style={tw`h-1.5`} />
                <MaintenanceContact contract={contract} />
              </>
            ) : null}
          </QueryState>
          <View style={tw`h-4`} />
          <View style={tw`items-center`}>
            <Pressable onPress={() => router.push("/(main)/contact-us")}>
              <AppText weight="bold" cls="text-[13px] text-primary">
                Something incorrect? Contact us
              </AppText>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function SectionTitle({ text }: { text: string }) {
  return (
    <AppText weight="bold" cls="text-base text-primary">
      {text}
    </AppText>
  );
}

// ─── Pool image + back button ─────────────────────────────────
function PoolImage({ uri }: { uri?: string }) {
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);
  return (
    <View style={tw`h-[260px] w-full`}>
      {failed || !uri ? (
        <View style={tw`w-full h-[260px] bg-line`} />
      ) : (
        <Previewable uri={uri}>
          <Image
            source={{ uri }}
            style={tw`w-full h-[260px]`}
            contentFit="cover"
            onError={() => setFailed(true)}
          />
        </Previewable>
      )}
      <Pressable
        onPress={() => router.back()}
        style={[tw`absolute left-4`, { top: insets.top + 12 }]}
      >
        <GradientView cls="w-9 h-9 rounded-full items-center justify-center">
          <FlutterIcon name="chevron-left" size={22} color="#FFFFFF" />
        </GradientView>
      </Pressable>
    </View>
  );
}

// ─── Current status ───────────────────────────────────────────
function Status({ overall }: { overall: PoolWater["overall"] }) {
  const o = OVERALL[overall];
  return (
    <View>
      <AppText weight="bold" cls="text-xs text-primary tracking-[0.4px]">
        CURRENT STATUS
      </AppText>
      <View style={tw`h-1`} />
      <AppText weight="bold" cls="text-[22px]" style={{ color: o.color }}>
        {o.title}
      </AppText>
      <View style={tw`h-1`} />
      <AppText weight="medium" cls="text-[13px] text-muted leading-[18.2px]">
        {o.description}
      </AppText>
    </View>
  );
}

// ─── Water chemistry ──────────────────────────────────────────
function Chemistry({ water }: { water: PoolWater }) {
  const items = WATER_KEYS.map((key) => water.readings.find((r) => r.key === key))
    .map((r) => (r ? toChemistryReading(r) : null))
    .filter((r): r is ChemistryReading => r !== null);
  if (items.length === 0) {
    return (
      <QueryState isEmpty emptyText="No readings yet" cls="py-4">
        {null}
      </QueryState>
    );
  }
  return (
    <View style={tw`${cardCls}`}>
      {items.map((r, i) => (
        <Fragment key={r.label}>
          <Reading r={r} />
          {i !== items.length - 1 ? <View style={tw`h-px mx-3 bg-line`} /> : null}
        </Fragment>
      ))}
    </View>
  );
}

function Reading({ r }: { r: ChemistryReading }) {
  return (
    <View style={tw`p-3`}>
      <View style={tw`flex-row items-center justify-between`}>
        <AppText weight="bold" cls="text-[13px] text-body">
          {r.label}
        </AppText>
        <StatusBadge r={r} />
      </View>
      <View style={tw`h-0.5`} />
      <View style={tw`flex-row items-baseline`}>
        <AppText weight="bold" cls="text-[26px]">
          {r.displayValue}
        </AppText>
        {r.unit ? (
          <>
            <View style={tw`w-1`} />
            <AppText weight="semibold" cls="text-base text-body">
              {r.unit}
            </AppText>
          </>
        ) : null}
      </View>
      <View style={tw`h-2.5`} />
      <RangeBar r={r} />
      <View style={tw`h-2.5`} />
      <RangeLabels r={r} />
    </View>
  );
}

function StatusBadge({ r }: { r: ChemistryReading }) {
  if (r.status === "optimal") {
    return (
      <View style={tw`flex-row items-center`}>
        <FlutterIcon name="check" size={16} color={GREEN} />
        <View style={tw`w-1`} />
        <AppText weight="bold" cls="text-[13px] text-success">
          {r.statusText}
        </AppText>
      </View>
    );
  }
  if (r.status === "high") {
    return (
      <View style={tw`flex-row items-center`}>
        <FlutterIcon name="arrow-upward" size={16} color="#3B1F1F" />
        <View style={tw`w-1`} />
        <AppText weight="bold" cls="text-[13px] text-[#3B1F1F]">
          {r.statusText}
        </AppText>
      </View>
    );
  }
  return (
    <AppText weight="bold" cls="text-[13px] text-warning">
      {r.statusText}
    </AppText>
  );
}

const fmt = (v: number) => (v === Math.round(v) ? String(Math.trunc(v)) : String(v));

function RangeLabels({ r }: { r: ChemistryReading }) {
  return (
    <View style={tw`flex-row items-center`}>
      <View style={tw`flex-1 items-start`}>
        <AppText weight="medium" cls="text-xs text-muted">
          {fmt(r.min)}
        </AppText>
      </View>
      <View style={[tw`items-center`, { flex: 2 }]}>
        <AppText weight="semibold" cls="text-xs text-body">
          {r.rangeLabel}
        </AppText>
      </View>
      <View style={tw`flex-1 items-end`}>
        <AppText weight="medium" cls="text-xs text-muted">
          {fmt(r.max)}
        </AppText>
      </View>
    </View>
  );
}

// ─── Range bar (grey track + green optimal zone + marker) ───────
function RangeBar({ r }: { r: ChemistryReading }) {
  const [w, setW] = useState(0);
  const span = r.max - r.min;
  const f = (v: number) => Math.min(1, Math.max(0, (v - r.min) / span));
  const markerColor = r.status === "low" ? "#EF9A3C" : "#3F1B1B";
  const markerWidth = 3.82;

  return (
    <View style={tw`h-[22px]`} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
      <View style={tw`absolute left-0 right-0 top-1 h-[14px] rounded bg-line`} />
      <View
        style={[
          tw`absolute top-1 h-[14px] rounded-sm bg-success`,
          { left: f(r.optimalMin) * w, width: (f(r.optimalMax) - f(r.optimalMin)) * w },
        ]}
      />
      <View
        style={[
          tw`absolute top-0 h-[22px] rounded-[1px]`,
          {
            left: f(r.value) * w - markerWidth / 2,
            width: markerWidth,
            backgroundColor: markerColor,
            shadowColor: "#000",
            shadowOpacity: 0.4,
            shadowRadius: 1.25,
            shadowOffset: { width: 0, height: 2 },
            elevation: 2,
          },
        ]}
      />
    </View>
  );
}

// ─── Chemistry history (tabs + bar chart) ────────────────────
function HistoryCard({ water }: { water: PoolWater }) {
  const [selectedTab, setSelectedTab] = useState(0);
  const [selectedBar, setSelectedBar] = useState(-1);

  const selectTab = (i: number) => {
    setSelectedTab(i);
    setSelectedBar(-1);
  };
  const selectBar = (i: number) => setSelectedBar((prev) => (prev === i ? -1 : i));
  // the last 7 readings of the selected tab, oldest first (the design draws 7 bars)
  const points = (water.history[WATER_KEYS[selectedTab]] ?? []).slice(-7);

  return (
    <View style={tw`${cardCls} p-2.5`}>
      <View style={tw`p-1 bg-[#F0F1F3] rounded-[10px] flex-row`}>
        {WATER_KEYS.map((key, i) => {
          const label = WATER_META[key].label;
          const selected = selectedTab === i;
          return (
            <Pressable key={label} onPress={() => selectTab(i)} style={tw`flex-1`}>
              <View
                style={[
                  tw`h-8 items-center justify-center`,
                  selected && tw`bg-white rounded-lg`,
                  selected && {
                    shadowColor: "#000",
                    shadowOpacity: 0.06,
                    shadowRadius: 1.5,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: 1,
                  },
                ]}
              >
                <AppText weight="bold" cls={`text-[11px] ${selected ? "text-ink" : "text-nav-muted"}`}>
                  {label}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={tw`h-4`} />
      {points.length === 0 ? (
        <AppText weight="medium" cls="text-[13px] text-muted text-center py-6">
          No readings yet
        </AppText>
      ) : (
        <BarChart points={points} selectedBar={selectedBar} onSelectBar={selectBar} />
      )}
    </View>
  );
}

function BarChart({
  points,
  selectedBar,
  onSelectBar,
}: {
  points: { date: string; value: number }[];
  selectedBar: number;
  onSelectBar: (i: number) => void;
}) {
  const { height: screenHeight } = useWindowDimensions();
  const values = points.map((p) => p.value);

  const maxVal = Math.max(...values);
  const minVal = Math.min(...values);
  const range = maxVal - minVal === 0 ? 1 : maxVal - minVal;

  // Chart height follows the screen height: shrinks on small screens
  const chartHeight = screenHeight < 700 ? 150 : 170;
  const tooltipReserve = 30; // reserved height for tooltip + margin
  const minBarHeight = 24;
  const maxBarHeight = chartHeight - tooltipReserve - minBarHeight;

  return (
    <View style={{ height: chartHeight }}>
      <View style={tw`flex-1 flex-row items-end`}>
        {values.map((v, i) => (
          <Pressable key={i} onPress={() => onSelectBar(i)} style={tw`flex-1 px-1.5 justify-end`}>
            <View style={[tw`items-center justify-end`, { height: tooltipReserve }]}>
              {selectedBar === i ? (
                <View
                  style={[
                    tw`px-2 py-1 bg-white rounded-md border border-line`,
                    {
                      shadowColor: "#000",
                      shadowOpacity: 0.08,
                      shadowRadius: 2,
                      shadowOffset: { width: 0, height: 2 },
                      elevation: 2,
                    },
                  ]}
                >
                  <AppText weight="bold" cls="text-[10px]">
                    {v.toFixed(v % 1 === 0 ? 0 : 1)}
                  </AppText>
                </View>
              ) : null}
            </View>
            <GradientView
              direction="vertical"
              cls="rounded"
              style={{ height: minBarHeight + ((v - minVal) / range) * (maxBarHeight - minBarHeight) }}
            />
          </Pressable>
        ))}
      </View>
      <View style={tw`h-2`} />
      <View style={tw`flex-row`}>
        {points.map((p, i) => (
          <View key={i} style={tw`flex-1`}>
            <AppText weight="medium" cls="text-[9px] text-placeholder text-center">
              {chartDate(p.date)}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Specifications ────────────────────────────────────────────
function Specifications({ details }: { details: PoolDetails }) {
  const { pool, property } = details;
  const rows: [string, string][] = [
    ["Pool Address", formatAddress(property) || "—"],
    ["Pool Type", poolTypeText(pool.poolType)],
    ["Water Volume", volumeText(pool.volumeM3)],
    ["Dimensions", dimensionsText(pool)],
    ["Water Type", waterTypeText(pool.waterType)],
    ["Surface Finish", surfaceTypeText(pool.surfaceType)],
  ];
  return (
    <View style={tw`${cardCls}`}>
      {rows.map(([label, value], i) => (
        <Fragment key={label}>
          <SpecRow label={label} value={value} />
          {i !== rows.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
        </Fragment>
      ))}
    </View>
  );
}

/**
 * Flutter: Text(label), Spacer(), Flexible(Text(value)). Spacer and Flexible share the free space
 * equally, so the value box starts half-way through it and is at most half of it wide.
 */
function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={tw`px-3 py-3 flex-row items-start`}>
      <AppText weight="medium" cls="text-[13px] text-muted">
        {label}
      </AppText>
      <View style={tw`flex-1`} />
      <View style={tw`flex-1 flex-row`}>
        <AppText weight="bold" cls="text-[13px] flex-shrink text-right">
          {value}
        </AppText>
      </View>
    </View>
  );
}

// ─── Maintenance contact (plan row of the pool's contract) ────────
function MaintenanceContact({ contract }: { contract: Contract }) {
  const ends = formatDayMonthYear(contract.endsAt);
  const subtitle =
    contract.status === "ACTIVE" && ends
      ? `Renews ${ends}`
      : contract.status === "AWAITING_SIGNATURE"
        ? "Awaiting your signature"
        : contract.status === "SIGNED"
          ? "Signed"
          : ends;
  return (
    <Pressable
      onPress={() => openContract(contract._id)}
      style={({ pressed }) => [tw`p-3 flex-row items-center ${cardCls}`, pressed && tw`bg-black/5`]}
    >
      <View style={tw`w-9 h-9 rounded-lg bg-primary-soft items-center justify-center`}>
        <FlutterIcon name="description_outlined" size={18} color={colors.primary} />
      </View>
      <View style={tw`flex-1 ml-[10px]`}>
        <AppText weight="bold" cls="text-[13px]">
          {`${planName(contract)} plan`}
        </AppText>
        {subtitle ? (
          <AppText weight="medium" cls="text-xs text-muted mt-0.5">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <FlutterIcon name="chevron-right" size={20} color={colors.ink} />
    </Pressable>
  );
}

// ─── Installed equipment ───────────────────────────────────────
function Equipment({ items }: { items: PoolEquipment[] }) {
  return (
    <View style={tw`${cardCls}`}>
      {items.map((e, i) => (
        <Fragment key={idOf(e)}>
          <EquipmentRow e={e} />
          {i !== items.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
        </Fragment>
      ))}
    </View>
  );
}

function EquipmentRow({ e }: { e: PoolEquipment }) {
  const badge = warrantyBadge(e);
  return (
    <View style={tw`px-3 py-3 flex-row items-start`}>
      <View style={tw`flex-1`}>
        <AppText weight="bold" cls="text-sm">
          {e.type}
        </AppText>
        <View style={tw`h-0.5`} />
        <AppText weight="medium" cls="text-xs text-muted">
          {[e.brand, e.model].filter(Boolean).join(" ")}
        </AppText>
      </View>
      <View style={tw`w-2`} />
      <View style={[tw`px-2.5 py-1.5 rounded-md flex-row items-center`, { backgroundColor: badge.color }]}>
        <FlutterIcon name="diamond" size={10} color="#FFFFFF" />
        <View style={tw`w-1`} />
        <AppText weight="bold" cls="text-[11px] text-white">
          {badge.text}
        </AppText>
      </View>
    </View>
  );
}
