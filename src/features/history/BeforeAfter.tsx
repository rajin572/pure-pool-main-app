import { Image } from "expo-image";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { PanResponder, Pressable, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import tw from "@/lib/tailwind";
import PhotoViewer from "./PhotoViewer";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Flutter Image.network(fit: cover, errorBuilder: grey container) */
function Photo({ url, width }: { url: string; width: number }) {
  const [failed, setFailed] = useState(false);
  if (failed || !url) return <View style={[tw`absolute top-0 left-0 bottom-0 bg-line`, { width }]} />;
  return (
    <Image
      source={{ uri: url }}
      contentFit="cover"
      onError={() => setFailed(true)}
      style={[tw`absolute top-0 left-0 bottom-0`, { width }]}
    />
  );
}

function Tag({ text }: { text: string }) {
  return (
    <View style={tw`px-[10px] py-[6px] rounded-md bg-[rgba(0,0,0,0.55)]`}>
      <AppText weight="bold" cls="text-[11px] text-white">
        {text}
      </AppText>
    </View>
  );
}

/**
 * Port of _buildBeforeAfter (300px tall before/after drag slider with overlays).
 * The slider shows the first before and first after photo; the expand button opens all of them full screen.
 * A report missing one side shows the other photo alone (no slider).
 */
export default function BeforeAfter({ before, after }: { before: string[]; after: string[] }) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const { width: winWidth } = useWindowDimensions();
  const [width, setWidth] = useState(winWidth);
  const [position, setPosition] = useState(0.5);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderTerminationRequest: () => false,
        // controller.updateSlider(value) => value.clamp(0.05, 0.95)
        onPanResponderMove: (e) => setPosition(Math.min(0.95, Math.max(0.05, e.nativeEvent.pageX / width))),
      }),
    [width],
  );

  const dx = position * width;
  const both = before.length > 0 && after.length > 0;
  const single = before.length > 0 ? before[0] : after[0];
  const viewerPhotos = [
    ...before.map((url) => ({ url, label: "BEFORE" })),
    ...after.map((url) => ({ url, label: "AFTER" })),
  ];

  return (
    <View style={tw`h-[300px] w-full`} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} {...(both ? pan.panHandlers : {})}>
      {both ? (
        <>
          {/* After image (bottom) */}
          <Photo url={after[0]} width={width} />

          {/* Before image (clipped to the left side) */}
          <View style={[tw`absolute top-0 left-0 bottom-0 overflow-hidden`, { width: dx }]}>
            <Photo url={before[0]} width={width} />
          </View>

          {/* Divider line */}
          <View style={[tw`absolute top-0 bottom-0 w-[3px] bg-white`, { left: dx - 1.5 }]} />

          {/* Drag handle */}
          <View
            style={[
              tw`absolute top-[134px] w-8 h-8 rounded-full bg-white items-center justify-center`,
              { left: dx - 16 },
            ]}
          >
            <FlutterIcon name="code" size={18} color="#1B1C1C" />
          </View>
        </>
      ) : (
        <Photo url={single ?? ""} width={width} />
      )}

      {/* BEFORE label */}
      {before.length > 0 ? (
        <View style={tw`absolute left-3 bottom-3`}>
          <Tag text="BEFORE" />
        </View>
      ) : null}
      {/* AFTER label (height of the back button) */}
      {after.length > 0 ? (
        <View style={[tw`absolute right-3 h-9 items-center justify-center`, { top: insets.top + 12 }]}>
          <Tag text="AFTER" />
        </View>
      ) : null}

      {/* Back button */}
      <Pressable onPress={() => router.back()} style={[tw`absolute left-4`, { top: insets.top + 12 }]}>
        <GradientView cls="w-9 h-9 rounded-full items-center justify-center">
          <FlutterIcon name="chevron-left" size={22} color="#FFFFFF" />
        </GradientView>
      </Pressable>

      {/* Expand button: all photos full screen */}
      {viewerPhotos.length > 0 ? (
        <Pressable
          onPress={() => setViewerOpen(true)}
          style={tw`absolute right-3 bottom-3 w-8 h-8 rounded-full bg-white items-center justify-center`}
        >
          <FlutterIcon name="open-in-full" size={16} color="#1B1C1C" />
        </Pressable>
      ) : null}
      {viewerOpen ? <PhotoViewer photos={viewerPhotos} onClose={() => setViewerOpen(false)} /> : null}
    </View>
  );
}
