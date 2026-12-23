import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, TextInput, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetPoolEquipmentQuery, useGetPoolsQuery } from "@/api/poolApi";
import { uploadImages, useUploadFilesMutation } from "@/api/uploadApi";
import { useCreateWarrantyClaimMutation } from "@/api/warrantyApi";
import { AppText, fontFamily } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import GradientButton from "@/components/ui/GradientButton";
import LabeledField from "@/components/ui/LabeledField";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import { getErrorMessage } from "@/lib/errors";
import { FLUTTER_INPUT_ML } from "@/lib/flutterText";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg, successMsg } from "@/lib/toast";
import { PoolChips, WarrantyChip } from "./warrantyView";

/** Backend limits: description 4000 characters, 8 photos (uploaded 4 per request). */
const MAX_PHOTOS = 8;
const MAX_DESCRIPTION = 4000;

const Label = ({ text }: { text: string }) => (
  <View style={tw`pb-2`}>
    <AppText weight="semibold" cls="text-[15px] text-ink">
      {text}
    </AppText>
  </View>
);

/**
 * New screen (no Flutter design): report a fault under warranty (`POST /warranty-claims`).
 * `?equipmentId=&poolId=` = a listed machine; without `equipmentId` the customer writes which machine it is.
 */
export default function WarrantyReportScreen() {
  const { poolId: poolIdParam, equipmentId } = useLocalSearchParams<{ poolId?: string; equipmentId?: string }>();
  const pools = useGetPoolsQuery();
  const list = pools.data?.data ?? [];
  const [pickedPoolId, setPickedPoolId] = useState<string | undefined>();
  const pool = list.find((p) => p._id === (pickedPoolId ?? poolIdParam)) ?? list[0];
  const equipment = useGetPoolEquipmentQuery(pool?._id ?? "", { skip: !pool || !equipmentId });
  const machine = equipmentId ? equipment.data?.data?.find((m) => m._id === equipmentId) : undefined;

  const [create] = useCreateWarrantyClaimMutation();
  const [upload] = useUploadFilesMutation();
  const [machineName, setMachineName] = useState("");
  const [model, setModel] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionMissing, setDescriptionMissing] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasSpace = photos.length < MAX_PHOTOS;

  const onUploadPhoto = async () => {
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.8,
      });
      if (result.canceled || result.assets.length === 0) return;
      setPhotos((prev) => [...prev, ...result.assets.slice(0, remaining).map((a) => a.uri)]);
    } catch {
      errorMsg("Error", "Could not open the gallery. Please try again.");
    }
  };

  const onSubmit = async () => {
    if (isSubmitting) return;
    if (!pool) return errorMsg("Pool required", "Select the pool this fault is on.");
    if (!equipmentId && !machineName.trim()) return errorMsg("Machine required", "Write which machine has the fault.");
    const text = description.trim();
    if (!text) {
      setDescriptionMissing(true);
      return errorMsg("Description required", "Please describe the fault.");
    }
    setIsSubmitting(true);
    try {
      // photos first (POST /uploads, 4 per call), then the claim with the returned URLs
      const urls = photos.length > 0 ? await uploadImages(upload, photos, "warranty") : undefined;
      const res = await create({
        poolId: pool._id,
        ...(equipmentId
          ? { equipmentId }
          : {
              machine: machineName.trim(),
              ...(model.trim() ? { model: model.trim() } : {}),
              ...(serialNumber.trim() ? { serialNumber: serialNumber.trim() } : {}),
            }),
        description: text,
        ...(urls ? { photos: urls } : {}),
      }).unwrap();
      successMsg("Fault reported", `Claim ${res.data.number} received. We will keep you informed.`);
      router.replace({ pathname: "/(main)/warranty-claim", params: { claimId: res.data._id } } as unknown as Href);
    } catch (e) {
      errorMsg("Could not send the report", getErrorMessage(e));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`pt-3 px-4`}>
        <ScreenHeader title="Report a fault" />
      </View>
      <QueryState
        isLoading={pools.isLoading}
        error={pools.error}
        onRetry={pools.refetch}
        isEmpty={list.length === 0}
        emptyText="You have no pool yet. Add a pool to report a fault."
      >
        <ScrollView style={tw`flex-1`} contentContainerStyle={tw`p-4`} keyboardShouldPersistTaps="handled">
          {equipmentId ? (
            <>
              <Label text="Machine" />
              <View style={tw`p-3 bg-white rounded-[14px] border border-line`}>
                {machine ? (
                  <>
                    <AppText weight="bold" cls="text-[15px] text-ink">
                      {machine.type}
                    </AppText>
                    {machine.brand || machine.model ? (
                      <AppText weight="medium" cls="text-xs text-muted mt-0.5">
                        {[machine.brand, machine.model].filter(Boolean).join(" ")}
                      </AppText>
                    ) : null}
                    <View style={tw`mt-2`}>
                      <WarrantyChip
                        within={machine.warrantyStatus === "VALID" ? true : machine.warrantyStatus === "EXPIRED" ? false : null}
                        endsAt={machine.warrantyEndsAt}
                      />
                    </View>
                  </>
                ) : (
                  <QueryState isLoading={equipment.isLoading} error={equipment.error} onRetry={equipment.refetch} isEmpty emptyText="Machine not found" cls="flex-none py-3">
                    {null}
                  </QueryState>
                )}
              </View>
              <View style={tw`h-4`} />
            </>
          ) : (
            <>
              {list.length > 1 ? (
                <>
                  <Label text="Pool" />
                  <PoolChips pools={list} selectedId={pool?._id} onSelect={setPickedPoolId} />
                  <View style={tw`h-2`} />
                </>
              ) : null}
              <LabeledField label="Which machine?" value={machineName} onChangeText={setMachineName} icon="build_outlined" hint="e.g. Pool pump" />
              <View style={tw`h-3`} />
              <LabeledField label="Model (optional)" value={model} onChangeText={setModel} icon="assignment_outlined" hint="Model name or number" />
              <View style={tw`h-3`} />
              <LabeledField label="Serial number (optional)" value={serialNumber} onChangeText={setSerialNumber} icon="assignment_outlined" hint="Printed on the machine label" />
              <View style={tw`h-4`} />
            </>
          )}

          <Label text="What is wrong?" />
          <View style={tw`h-[120px] p-3 bg-white rounded-[10px] border ${descriptionMissing ? "border-danger" : "border-line"}`}>
            <TextInput
              value={description}
              onChangeText={(v) => {
                setDescription(v);
                if (v.trim()) setDescriptionMissing(false);
              }}
              maxLength={MAX_DESCRIPTION}
              multiline
              textAlignVertical="top"
              placeholder="Describe the fault: what happens and since when"
              placeholderTextColor={colors.placeholder}
              style={[FLUTTER_INPUT_ML, [tw`flex-1 p-0 text-[13px] text-ink`, { fontFamily: fontFamily(description ? "medium" : "regular"), lineHeight: 20 }]]}
            />
          </View>
          <View style={tw`h-4`} />

          <Label text="Photos (Optional)" />
          <Pressable onPress={hasSpace ? onUploadPhoto : undefined}>
            <View style={tw`w-full h-[140px] bg-white rounded-md items-center justify-center border-[1.2px] border-dashed border-line-strong`}>
              <SvgIcon source={ImagesLink.gallery} width={49} height={49} />
              <View style={tw`h-0.5`} />
              <AppText weight="medium" cls="text-[15px] text-[#505050]">
                {hasSpace ? "Upload images here or click to browse" : "Maximum photos added"}
              </AppText>
              <View style={tw`h-0.5`} />
              <AppText cls="text-xs text-[#505050]">{`PNG, JPG, WEBP · up to ${MAX_PHOTOS} photos`}</AppText>
            </View>
          </Pressable>
          <View style={tw`h-3`} />
          <PhotoThumbnails photos={photos} onRemove={(index) => setPhotos((prev) => prev.filter((_, i) => i !== index))} />
        </ScrollView>

        <View style={tw`pt-2 px-4 pb-4`}>
          <GradientButton text={isSubmitting ? "Sending..." : "Send report"} height={48} onPress={isSubmitting ? () => {} : onSubmit} />
        </View>
      </QueryState>
    </SafeAreaView>
  );
}

function PhotoThumbnails({ photos, onRemove }: { photos: string[]; onRemove: (index: number) => void }) {
  const { width } = useWindowDimensions();
  if (photos.length === 0) return null;
  // 4 columns, 10px spacing, square cells inside the 16px page padding
  const cell = (width - 32 - 3 * 10) / 4;
  return (
    <View style={tw`flex-row flex-wrap gap-2.5`}>
      {photos.map((uri, index) => (
        <View key={`${uri}-${index}`} style={{ width: cell, height: cell }}>
          <Image source={{ uri }} style={tw`w-full h-full rounded-[10px]`} contentFit="cover" />
          <Pressable onPress={() => onRemove(index)} style={tw`absolute top-1 right-1 p-[3px] rounded-full bg-black/54`}>
            <FlutterIcon name="close" size={14} color="#FFFFFF" />
          </Pressable>
        </View>
      ))}
    </View>
  );
}
