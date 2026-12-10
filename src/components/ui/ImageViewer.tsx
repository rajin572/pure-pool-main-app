import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import tw from "@/lib/tailwind";

/** Full-screen photo viewer: swipe between photos, tap X (or back) to close. */
export function ImageViewer({ uris, initialIndex = 0, onClose }: { uris: string[]; initialIndex?: number; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(initialIndex);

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
          {uris.map((u, i) => (
            <Image key={`${u}-${i}`} source={{ uri: u }} contentFit="contain" style={{ width, height }} />
          ))}
        </ScrollView>
        <View
          pointerEvents="box-none"
          style={[tw`absolute left-0 right-0 flex-row items-center justify-between px-4`, { top: insets.top + 12 }]}
        >
          <View style={tw`px-[10px] py-[6px] rounded-md bg-[rgba(0,0,0,0.55)]`}>
            <AppText weight="bold" cls="text-[11px] text-white">
              {uris.length > 1 ? `${index + 1}/${uris.length}` : " "}
            </AppText>
          </View>
          <Pressable onPress={onClose} hitSlop={8} style={tw`w-9 h-9 rounded-full bg-white items-center justify-center`}>
            <FlutterIcon name="close" size={20} color="#1B1C1C" />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

/** Makes any photo tappable: opens it full screen (with the other photos of `gallery` to swipe through). */
export function Previewable({
  uri,
  gallery,
  style,
  children,
}: {
  uri?: string | null;
  gallery?: (string | null | undefined)[];
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  if (!uri) return <View style={style}>{children}</View>;
  const uris = (gallery ?? [uri]).filter((u): u is string => !!u);
  const start = Math.max(0, uris.indexOf(uri));
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={style}>
        {children}
      </Pressable>
      {open ? <ImageViewer uris={uris.length ? uris : [uri]} initialIndex={start} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
