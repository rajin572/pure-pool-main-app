import { Pressable, useWindowDimensions, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import SvgIcon from "@/components/ui/SvgIcon";
import tw from "@/lib/tailwind";
import { ErrorText, PageShell, PrimaryButton } from "./components";
import { continueFromPoolShape, poolShapeOptions, selectPoolShape, usePoolRegistration } from "./store";

export default function PoolShapeScreen() {
  const s = usePoolRegistration();
  const { width } = useWindowDimensions();
  // GridView.count: 2 columns, 12 spacing, childAspectRatio 1.35, inside 16px side padding
  const cellW = (width - 32 - 12) / 2;
  const cellH = cellW / 1.35;

  return (
    <PageShell step={3} title="Pool Shape">
      <View style={tw`h-5`} />

      <View style={tw`flex-row flex-wrap justify-between`}>
        {poolShapeOptions.map((shape, index) => {
          const isSelected = s.selectedPoolShape === shape.id;
          return (
            <Pressable
              key={shape.id}
              onPress={() => selectPoolShape(shape.id)}
              style={[
                tw`bg-white rounded-xl py-[10px] items-center justify-center ${isSelected ? "border-primary" : "border-line"}`,
                { width: cellW, height: cellH, borderWidth: isSelected ? 2 : 1, marginBottom: index < poolShapeOptions.length - 2 ? 12 : 0 },
              ]}
            >
              <View style={tw`flex-1 w-full px-4 items-center justify-center`}>
                <SvgIcon source={shape.icon} style={{ width: "100%", height: "100%", maxWidth: 143, maxHeight: 88 }} />
              </View>
              <View style={tw`h-2`} />
              <AppText weight="semibold" cls="text-[15px]">
                {shape.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <ErrorText text={s.poolShapeError} top={8} />

      <View style={tw`h-8`} />

      <PrimaryButton text="Continue" onPress={continueFromPoolShape} loading={s.isLoading} />

      <View style={tw`h-8`} />
    </PageShell>
  );
}
