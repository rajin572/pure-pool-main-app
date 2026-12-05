import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import tw from "@/lib/tailwind";
import { FieldLabel, InputField, PageShell, PrimaryButton } from "./components";
import {
  continueFromPoolSpecifications,
  poolTypeOptions,
  selectPoolType,
  selectSurfaceFinish,
  selectWaterTreatment,
  setDepth,
  setLength,
  setVolume,
  setWidth,
  surfaceFinishOptions,
  usePoolRegistration,
  waterTreatmentOptions,
} from "./store";

/** Flutter Wrap(spacing: 10, runSpacing: 10) of selectable chips. */
function ChipWrap({ options, selected, onSelect }: { options: string[]; selected: string; onSelect: (v: string) => void }) {
  return (
    <View style={tw`flex-row flex-wrap -mr-[10px] -mb-[10px]`}>
      {options.map((option) => {
        const isSelected = option === selected;
        const label = (
          <AppText weight="semibold" cls={`text-sm ${isSelected ? "text-white" : "text-ink-dark"}`}>
            {option}
          </AppText>
        );
        return (
          <Pressable key={option} onPress={() => onSelect(option)} style={tw`mr-[10px] mb-[10px]`}>
            {isSelected ? (
              // transparent 1px border keeps the same outer size as the unselected chip
              <GradientView cls="px-[18px] py-[14px] rounded-xl border border-transparent">{label}</GradientView>
            ) : (
              <View style={tw`px-[18px] py-[14px] rounded-xl bg-white border border-line`}>{label}</View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function PoolSpecificationsScreen() {
  const s = usePoolRegistration();

  return (
    <PageShell step={2} title="Pool specifications" subtitle="Tell us about the pool itself — skip anything you're unsure of.">
      <View style={tw`h-5`} />

      <FieldLabel text="Pool Type" />
      <View style={tw`h-[6px]`} />
      <ChipWrap options={poolTypeOptions} selected={s.selectedPoolType} onSelect={selectPoolType} />

      <View style={tw`h-[18px]`} />

      <FieldLabel text="Approximate Volume (litres)" />
      <View style={tw`h-[6px]`} />
      <InputField value={s.volume} onChangeText={setVolume} hint="e.g. 55000" keyboardType="number-pad" error={s.specErrors.volume} />

      <View style={tw`h-[18px]`} />

      <FieldLabel text="Dimensions (metres)" />
      <View style={tw`h-[6px]`} />
      <View style={tw`flex-row items-start`}>
        <View style={tw`flex-1`}>
          <InputField value={s.length} onChangeText={setLength} hint="L (m)" keyboardType="decimal-pad" error={s.specErrors.length} />
        </View>
        <View style={tw`w-[10px]`} />
        <View style={tw`flex-1`}>
          <InputField value={s.width} onChangeText={setWidth} hint="W (m)" keyboardType="decimal-pad" error={s.specErrors.width} />
        </View>
        <View style={tw`w-[10px]`} />
        <View style={tw`flex-1`}>
          <InputField value={s.depth} onChangeText={setDepth} hint="D (m)" keyboardType="decimal-pad" error={s.specErrors.depth} />
        </View>
      </View>

      <View style={tw`h-[18px]`} />

      <FieldLabel text="Water Treatment" />
      <View style={tw`h-[6px]`} />
      <ChipWrap options={waterTreatmentOptions} selected={s.selectedWaterTreatment} onSelect={selectWaterTreatment} />

      <View style={tw`h-[18px]`} />

      <FieldLabel text="Surface Finish" />
      <View style={tw`h-[6px]`} />
      <ChipWrap options={surfaceFinishOptions} selected={s.selectedSurfaceFinish} onSelect={selectSurfaceFinish} />

      <View style={tw`h-7`} />

      <PrimaryButton text="Continue" onPress={continueFromPoolSpecifications} loading={s.isLoading} />

      <View style={tw`h-8`} />
    </PageShell>
  );
}
