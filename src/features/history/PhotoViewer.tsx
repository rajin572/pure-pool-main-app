import { Image } from "expo-image";
import { useState } from "react";
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import tw from "@/lib/tailwind";

export interface ViewerPhoto {
  url: string;
  /** "BEFORE" / "AFTER" */
  label: string;
}

/** Full-screen photo viewer: swipe between the report's before and after photos, pinch to zoom on iOS. */
export default function PhotoViewer({
  photos,
  initialIndex = 0,
  onClose,
}: {
  photos: ViewerPhoto[];
  initialIndex?: number;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(initialIndex);
  const current = photos[index];

  return (
    <Modal visible animationType="fade" transparent onRequestClose={onClose} statusBarTranslucent>
      <View style={tw`flex-1 bg-black`}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: initialIndex * width, y: 0 }}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {photos.map((p, i) => (
            <ScrollView
              key={`${p.url}-${i}`}
              style={{ width, height }}
              contentContainerStyle={{ width, height, alignItems: "center", justifyContent: "center" }}
              maximumZoomScale={4}
              minimumZoomScale={1}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              centerContent
            >
              <Image source={{ uri: p.url }} contentFit="contain" style={{ width, height }} />
            </ScrollView>
          ))}
        </ScrollView>

        <View
          pointerEvents="box-none"
          style={[tw`absolute left-0 right-0 flex-row items-center justify-between px-4`, { top: insets.top + 12 }]}
        >
          <View style={tw`px-[10px] py-[6px] rounded-md bg-[rgba(0,0,0,0.55)]`}>
            <AppText weight="bold" cls="text-[11px] text-white">
              {current ? `${current.label} · ${index + 1}/${photos.length}` : ""}
            </AppText>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            style={tw`w-9 h-9 rounded-full bg-white items-center justify-center`}
          >
            <FlutterIcon name="close" size={20} color="#1B1C1C" />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
