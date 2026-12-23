import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useGetPoolQuery, useSetVisitSlotMutation } from "@/api/poolApi";
import GradientButton from "@/components/ui/GradientButton";
import { errorMsg, successMsg } from "@/lib/toast";
import { getErrorMessage } from "@/lib/errors";
import type { PoolDetails } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import QueryState from "@/components/ui/QueryState";
import { POOL_TYPE, SURFACE_TYPE, WATER_TYPE } from "@/features/pool-registration/store";
import { metres, typeLabel, volumeLitres } from "@/features/pools/poolView";
import { assetUrl } from "@/lib/asset";
import tw from "@/lib/tailwind";
import SubScreen from "../components/SubScreen";
import { usePullRefresh } from "@/lib/pullRefresh";

/** Chip options as the design draws them (read-only here; a backend value outside them selects no chip). */
const POOL_TYPES = ["Residential", "Commercial", "I don't know"];
const WATER_TREATMENTS = ["Saltwater", "Chlorine", "I don't know"];
const SURFACE_FINISHES = ["Tile (Gresite)", "Liner / Vinyl", "Polyester / Fibreglass", "I don't know"];

const Label = ({ text }: { text: string }) => (
  <AppText weight="semibold" cls="text-xs text-ink pb-1.5">
    {text}
  </AppText>
);

const Box = ({ value, minHeight = 44 }: { value: string; minHeight?: number }) => (
  <View
    style={[
      tw`w-full px-3 py-3 justify-center bg-white rounded-[10px] border border-line`,
      { minHeight },
    ]}
  >
    <AppText weight="semibold" cls="text-xs text-ink">
      {value}
    </AppText>
  </View>
);

const Field = ({ label, value, minHeight }: { label: string; value: string; minHeight?: number }) => (
  <View>
    <Label text={label} />
    <Box value={value} minHeight={minHeight} />
  </View>
);

function Chip({ text, isSelected }: { text: string; isSelected: boolean }) {
  const label = (
    <AppText weight="bold" cls={`text-xs ${isSelected ? "text-white" : "text-ink"}`} numberOfLines={1}>
      {text}
    </AppText>
  );
  return isSelected ? (
    <GradientView cls="h-10 px-1 rounded-[10px] items-center justify-center">{label}</GradientView>
  ) : (
    <View style={tw`h-10 px-1 rounded-[10px] bg-white border border-line items-center justify-center`}>{label}</View>
  );
}

function ChipGroup({ options, selected, columns = 3 }: { options: string[]; selected: number; columns?: number }) {
  const rows: string[][] = [];
  for (let i = 0; i < options.length; i += columns) rows.push(options.slice(i, i + columns));
  return (
    <View>
      {rows.map((row, r) => (
        <View key={r} style={tw`flex-row ${r > 0 ? "mt-2" : ""}`}>
          {Array.from({ length: columns }, (_, j) => {
            const index = r * columns + j;
            return (
              <View key={j} style={tw`flex-1 ${j > 0 ? "ml-2" : ""}`}>
                {index < options.length ? <Chip text={options[index]} isSelected={index === selected} /> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const DAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// 08:00 to 17:30 every half hour: the range the API accepts.
const TIMES = Array.from({ length: 20 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

function SlotChip({ text, isSelected, onPress }: { text: string; isSelected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={tw`mr-2 mb-2`}>
      <View style={tw`h-9 px-3 rounded-[10px] items-center justify-center ${isSelected ? "bg-primary" : "bg-white border border-line"}`}>
        <AppText weight="bold" cls={`text-xs ${isSelected ? "text-white" : "text-ink"}`}>
          {text}
        </AppText>
      </View>
    </Pressable>
  );
}

/**
 * Client document, 22 December 2026: the customer picks the weekly visit day and time; every week's
 * visit is booked on it (the visits from tomorrow move when it changes).
 */
function VisitDayPicker({ poolId, weekDay, startTime }: { poolId: string; weekDay?: number; startTime?: string }) {
  const [day, setDay] = useState(weekDay && weekDay >= 1 && weekDay <= 5 ? weekDay : 0);
  const [time, setTime] = useState(startTime && TIMES.includes(startTime) ? startTime : "");
  const [setSlot, { isLoading }] = useSetVisitSlotMutation();
  const changed = !!day && !!time && (day !== weekDay || time !== startTime);

  const save = async () => {
    if (!changed || isLoading) return;
    try {
      const res = await setSlot({ poolId, weekDay: day, startTime: time }).unwrap();
      successMsg(
        "Visit day saved",
        res.data.moved ? `From tomorrow your visits are on ${DAY_NAMES[day]} at ${time}.` : `Your weekly visits will be on ${DAY_NAMES[day]} at ${time}.`,
      );
    } catch (e) {
      errorMsg("Could not save", getErrorMessage(e));
    }
  };

  return (
    <View style={tw`p-3 bg-white rounded-[10px] border border-line`}>
      <AppText weight="bold" cls="text-sm text-ink">
        Weekly visit day
      </AppText>
      <AppText cls="text-xs text-ink pt-1 pb-2">Your technician comes on this day every week.</AppText>
      <View style={tw`flex-row flex-wrap`}>
        {DAYS.map((d) => (
          <SlotChip key={d.value} text={d.label} isSelected={day === d.value} onPress={() => setDay(d.value)} />
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {TIMES.map((t) => (
          <SlotChip key={t} text={t} isSelected={time === t} onPress={() => setTime(t)} />
        ))}
      </ScrollView>
      {changed ? (
        <View style={tw`pt-1`}>
          <GradientButton text={isLoading ? "Saving…" : "Save visit day"} onPress={save} />
        </View>
      ) : null}
    </View>
  );
}

/** Port of screen/my_pool_detail_screen.dart + controller/my_pool_detail_controller.dart (read-only, GET /pools/:id?poolId=). */
export default function MyPoolDetailScreen() {
  const { poolId } = useLocalSearchParams<{ poolId?: string }>();
  const { data, isLoading, error, refetch } = useGetPoolQuery(poolId ?? "", { skip: !poolId });
  const details = data?.data;

  return (
    <SubScreen title="My Pool">
      <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={!details} emptyText="Pool not found">
        {details ? <PoolForm details={details} /> : null}
      </QueryState>
    </SubScreen>
  );
}

function PoolForm({ details }: { details: PoolDetails }) {
  const refreshControl = usePullRefresh();
  const { pool, property } = details;
  const photos = (pool.photos ?? []).map((p) => assetUrl(p) as string);
  const litres = volumeLitres(pool.volumeM3);
  const [gridWidth, setGridWidth] = useState(0);
  const cellW = (gridWidth - 8) / 2;
  const cellH = cellW / 1.3;

  return (
    <>
      <ScrollView refreshControl={refreshControl} style={tw`flex-1`} contentContainerStyle={tw`px-4 pt-4 pb-6`}>
        <Field label="Pool Address" value={property?.address ?? ""} />
        <View style={tw`h-3`} />
        <View style={tw`flex-row items-start`}>
          <View style={{ flex: 3 }}>
            <Field label="City" value={property?.city ?? ""} />
          </View>
          <View style={tw`w-3`} />
          <View style={{ flex: 2 }}>
            <Field label="Postal Code" value={property?.postalCode ?? ""} />
          </View>
        </View>
        <View style={tw`h-3`} />
        <Field label="Access instructions" value={pool.accessInstructions ?? ""} minHeight={72} />
        <View style={tw`h-3`} />
        <VisitDayPicker
          key={`${pool._id}-${pool.preferredVisitWeekDay}-${pool.preferredVisitTime}`}
          poolId={pool._id}
          weekDay={pool.preferredVisitWeekDay}
          startTime={pool.preferredVisitTime}
        />
        <View style={tw`h-3`} />
        <Label text="Pool Type" />
        <ChipGroup options={POOL_TYPES} selected={POOL_TYPES.indexOf(typeLabel(POOL_TYPE, pool.poolType))} />
        <View style={tw`h-3`} />
        <Field label="Approximate Volume" value={litres === undefined ? "" : `${String(litres).replace(/B(?=(d{3})+(?!d))/g, ",")} L`} />
        <View style={tw`h-3`} />
        <Label text="Dimensions (metres)" />
        <View style={tw`flex-row`}>
          <View style={tw`flex-1`}>
            <Box value={metres(pool.length)} />
          </View>
          <View style={tw`w-2`} />
          <View style={tw`flex-1`}>
            <Box value={metres(pool.width)} />
          </View>
          <View style={tw`w-2`} />
          <View style={tw`flex-1`}>
            <Box value={metres(pool.depth)} />
          </View>
        </View>
        <View style={tw`h-3`} />
        <Label text="Water Treatment" />
        <ChipGroup options={WATER_TREATMENTS} selected={WATER_TREATMENTS.indexOf(typeLabel(WATER_TYPE, pool.waterType))} />
        <View style={tw`h-3`} />
        <Label text="Surface Finish" />
        <ChipGroup options={SURFACE_FINISHES} selected={SURFACE_FINISHES.indexOf(typeLabel(SURFACE_TYPE, pool.surfaceType))} columns={2} />
        <View style={tw`h-4`} />
        <AppText weight="bold" cls="text-base text-primary">
          Photos
        </AppText>
        <View style={tw`h-2`} />
        <View style={tw`flex-row flex-wrap`} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
          {gridWidth > 0
            ? photos.map((url, i) => (
                <View
                  key={i}
                  style={[
                    tw`rounded-[10px] bg-line overflow-hidden`,
                    { width: cellW, height: cellH, marginRight: i % 2 === 0 ? 8 : 0, marginBottom: i < photos.length - 2 ? 8 : 0 },
                  ]}
                >
                  <Image source={{ uri: url }} style={{ width: cellW, height: cellH }} contentFit="cover" />
                </View>
              ))
            : null}
        </View>
        <View style={tw`h-3`} />
        <Field label="Equipment Notes" value={pool.equipmentNotes ?? ""} minHeight={72} />
      </ScrollView>
    </>
  );
}
