import { Image } from "expo-image";
import { Pressable, useWindowDimensions, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import { assetUrl } from "@/lib/asset";
import tw from "@/lib/tailwind";
import { PageShell, PrimaryButton } from "./components";
import { continueFromPoolPhotos, maxPoolPhotos, pickPoolPhotos, removePoolPhoto, usePoolRegistration } from "./store";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Port of DottedUploadBox (dashed 1.2px #D1D5DB border, radius 6, 160px tall). */
function DottedUploadBox({ hasSpace }: { hasSpace: boolean }) {
  return (
    <View style={tw`w-full h-[160px] bg-white rounded-[6px] items-center justify-center border-[1.2px] border-dashed border-line-strong`}>
      <SvgIcon source={ImagesLink.gallery} size={49} />
      <View style={tw`h-[2px]`} />
      <AppText weight="medium" cls="text-[15px] text-[#505050]">
        {hasSpace ? "Upload images here or click to browse" : "Maximum photos added"}
      </AppText>
      <View style={tw`h-[2px]`} />
      <AppText cls="text-xs text-[#505050]">PNG, JPG, WEBP up to 5MB each</AppText>
    </View>
  );
}

export default function PoolPhotosScreen() {
  const s = usePoolRegistration();
  const { width } = useWindowDimensions();
  const hasSpace = s.poolPhotos.length < maxPoolPhotos;
  // GridView: 4 columns, 10 spacing, square cells
  const cell = (width - 32 - 30) / 4;

  return (
    <PageShell step={4} title="Pool photos" subtitle="Add up to 4 photos of your pool and pump room (optional)." subtitleSize={16}>
      <View style={tw`h-5`} />

      <Pressable onPress={hasSpace ? pickPoolPhotos : undefined}>
        <DottedUploadBox hasSpace={hasSpace} />
      </Pressable>

      <View style={tw`h-4`} />

      {s.poolPhotos.length > 0 ? (
        <View style={tw`flex-row flex-wrap`}>
          {s.poolPhotos.map((uri, index) => (
            <View
              key={`${uri}-${index}`}
              style={{ width: cell, height: cell, marginRight: index % 4 === 3 ? 0 : 10 }}
            >
              <Image source={{ uri: assetUrl(uri) }} contentFit="cover" style={tw`w-full h-full rounded-[10px]`} />
              <Pressable onPress={() => removePoolPhoto(index)} style={tw`absolute top-1 right-1`}>
                <View style={tw`p-[3px] rounded-full bg-[rgba(0,0,0,0.54)]`}>
                  <FlutterIcon name="close" size={14} color="#FFFFFF" />
                </View>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      <View style={tw`h-7`} />

      <PrimaryButton text="Continue" onPress={continueFromPoolPhotos} loading={s.isLoading} />

      <View style={tw`h-8`} />
    </PageShell>
  );
}
