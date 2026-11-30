import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Modal, Pressable, ScrollView, TextInput, View, useWindowDimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useGetPoolsQuery } from "@/api/poolApi";
import { useCreateServiceRequestMutation } from "@/api/serviceRequestApi";
import { uploadImages, useUploadFilesMutation } from "@/api/uploadApi";
import type { PoolListItem } from "@/api/types";
import { AppText, fontFamily } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import GradientButton from "@/components/ui/GradientButton";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg } from "@/lib/toast";
import tw, { colors } from "@/lib/tailwind";
import { FLUTTER_INPUT_ML } from "@/lib/flutterText";
import RequestSubmittedDialog from "./RequestSubmittedDialog";
import { MAX_PHOTOS, SERVICE_CATEGORIES, URGENCY_LEVELS, URGENCY_VALUE } from "./serviceRequestData";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Port of service_request/service_request_form_screen.dart + ServiceRequestController form state. */
export default function ServiceRequestFormScreen() {
  // `poolId` (optional): preselects that pool, e.g. "Request this service" on History details.
  const { categoryId, poolId: poolIdParam } = useLocalSearchParams<{ categoryId?: string; poolId?: string }>();
  const category = SERVICE_CATEGORIES.find((c) => c.id === categoryId) ?? SERVICE_CATEGORIES[0];

  const poolsQuery = useGetPoolsQuery();
  const pools = poolsQuery.data?.data ?? [];
  const [create] = useCreateServiceRequestMutation();
  const [upload] = useUploadFilesMutation();

  // Form state (openCategory resets it: the preselected or first pool, Normal, empty description, no photos)
  const [pickedPoolId, setPickedPoolId] = useState<string | null>(null);
  const selectedPool: PoolListItem | undefined =
    pools.find((p) => p._id === pickedPoolId) ?? pools.find((p) => p._id === poolIdParam) ?? pools[0];
  const [selectedUrgency, setSelectedUrgency] = useState("Normal");
  const [description, setDescription] = useState("");
  const [descriptionMissing, setDescriptionMissing] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [poolPickerOpen, setPoolPickerOpen] = useState(false);
  const [submittedReference, setSubmittedReference] = useState<string | null>(null);

  const hasSpace = photos.length < MAX_PHOTOS;

  const onUploadPhoto = async () => {
    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.8,
      });
      if (result.canceled || result.assets.length === 0) return;
      const added = result.assets.slice(0, remainingSlots).map((a) => a.uri);
      setPhotos((prev) => [...prev, ...added]);
    } catch {
      errorMsg("Error", "Could not open the gallery. Please try again.");
    }
  };

  const onSubmit = async () => {
    if (isSubmitting) return;
    if (!selectedPool) return errorMsg("Pool required", "Select the pool this request is for.");
    const text = description.trim();
    if (!text) {
      setDescriptionMissing(true);
      return errorMsg("Description required", "Please describe what's happening.");
    }
    setIsSubmitting(true);
    try {
      // photos first (POST /uploads, 4 per call), then the request with the returned URLs
      const attachments = photos.length > 0 ? await uploadImages(upload, photos, "request") : undefined;
      const res = await create({
        poolId: selectedPool._id,
        kind: category.kind,
        urgency: URGENCY_VALUE[selectedUrgency],
        description: text,
        ...(attachments ? { attachments } : {}),
      }).unwrap();
      setSubmittedReference(res.data.number);
    } catch (e) {
      errorMsg("Could not submit request", getErrorMessage(e));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`pt-3 px-4`}>
        <ScreenHeader title={category.title} />
      </View>
      <QueryState
        isLoading={poolsQuery.isLoading}
        error={poolsQuery.error}
        onRetry={poolsQuery.refetch}
        isEmpty={pools.length === 0}
        emptyText="You have no pool yet. Add a pool to send a service request."
      >
      <ScrollView style={tw`flex-1`} contentContainerStyle={tw`p-4`} keyboardShouldPersistTaps="handled">
        <Label text="Select Pool" />
        <Pressable
          onPress={() => setPoolPickerOpen(true)}
          style={tw`h-12 px-3 bg-white rounded-[10px] border border-line flex-row items-center`}
        >
          <AppText weight="semibold" cls="flex-1 text-[13px] text-ink">
            {selectedPool?.name}
          </AppText>
          <FlutterIcon name="keyboard-arrow-down" size={20} color={colors.placeholder} />
        </Pressable>
        <View style={tw`h-4`} />

        <Label text="Urgency" />
        <View style={tw`flex-row`}>
          {URGENCY_LEVELS.map((level, i) => (
            <View key={level} style={tw`flex-1 ${i !== URGENCY_LEVELS.length - 1 ? "mr-2" : ""}`}>
              <UrgencyChip level={level} selected={selectedUrgency === level} onPress={() => setSelectedUrgency(level)} />
            </View>
          ))}
        </View>
        <View style={tw`h-4`} />

        <Label text="Description" />
        <View style={tw`h-[90px] p-3 bg-white rounded-[10px] border ${descriptionMissing ? "border-danger" : "border-line"}`}>
          <TextInput
            value={description}
            onChangeText={(v) => {
              setDescription(v);
              if (v.trim()) setDescriptionMissing(false);
            }}
            maxLength={8000}
            multiline
            textAlignVertical="top"
            placeholder="Describe what's happening"
            placeholderTextColor={colors.placeholder}
            style={[FLUTTER_INPUT_ML, [
              tw`flex-1 p-0 text-[13px] text-ink`,
              { fontFamily: fontFamily(description ? "medium" : "regular"), lineHeight: 20 },
            ]]}
          />
        </View>
        <View style={tw`h-4`} />

        <Label text={`Upload Photos${category.id === "equipment_breakdown" ? "" : " (Optional)"}`} />
        <Pressable onPress={hasSpace ? onUploadPhoto : undefined}>
          <View style={tw`w-full h-[160px] bg-white rounded-md items-center justify-center border-[1.2px] border-dashed border-line-strong`}>
            <SvgIcon source={ImagesLink.gallery} width={49} height={49} />
            <View style={tw`h-0.5`} />
            <AppText weight="medium" cls="text-[15px] text-[#505050]">
              {hasSpace ? "Upload images here or click to browse" : "Maximum photos added"}
            </AppText>
            <View style={tw`h-0.5`} />
            <AppText cls="text-xs text-[#505050]">PNG, JPG, WEBP up to 5MB each</AppText>
          </View>
        </Pressable>
        <View style={tw`h-3`} />

        <PhotoThumbnails photos={photos} onRemove={(index) => setPhotos((prev) => prev.filter((_, i) => i !== index))} />
      </ScrollView>

      <View style={tw`pt-2 px-4 pb-4`}>
        <GradientButton
          text={isSubmitting ? "Submitting..." : "Submit"}
          height={48}
          onPress={isSubmitting ? () => {} : onSubmit}
        />
      </View>
      </QueryState>

      <PoolPicker
        visible={poolPickerOpen}
        pools={pools}
        onClose={() => setPoolPickerOpen(false)}
        onSelect={(pool) => {
          setPickedPoolId(pool._id);
          setPoolPickerOpen(false);
        }}
      />
      <RequestSubmittedDialog
        visible={submittedReference !== null}
        reference={submittedReference ?? ""}
        onDone={() => {
          setSubmittedReference(null); // dialog closes
          if (router.canGoBack()) router.back(); // back from the form screen
        }}
      />
    </SafeAreaView>
  );
}

function Label({ text }: { text: string }) {
  return (
    <View style={tw`pb-2`}>
      <AppText weight="semibold" cls="text-[15px] text-ink">
        {text}
      </AppText>
    </View>
  );
}

function UrgencyChip({ level, selected, onPress }: { level: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress}>
      {selected ? (
        <GradientView cls="h-10 rounded-[10px] items-center justify-center">
          <AppText weight="bold" cls="text-[13px] text-white">
            {level}
          </AppText>
        </GradientView>
      ) : (
        <View style={tw`h-10 rounded-[10px] bg-white border border-line items-center justify-center`}>
          <AppText weight="bold" cls="text-[13px] text-ink">
            {level}
          </AppText>
        </View>
      )}
    </Pressable>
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
          <Pressable
            onPress={() => onRemove(index)}
            style={tw`absolute top-1 right-1 p-[3px] rounded-full bg-black/54`}
          >
            <FlutterIcon name="close" size={14} color="#FFFFFF" />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

/** Get.bottomSheet pool picker: white sheet, 20px top radius, ListTile per pool. */
function PoolPicker({
  visible,
  pools,
  onClose,
  onSelect,
}: {
  visible: boolean;
  pools: PoolListItem[];
  onClose: () => void;
  onSelect: (pool: PoolListItem) => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={tw`flex-1 justify-end`}>
        <Pressable style={tw`absolute left-0 right-0 top-0 bottom-0 bg-black/54`} onPress={onClose} />
        <View style={[tw`py-4 bg-white rounded-t-[20px]`, { paddingBottom: 16 + insets.bottom }]}>
          {pools.map((pool) => (
            <Pressable
              key={pool._id}
              onPress={() => onSelect(pool)}
              style={({ pressed }) => [tw`min-h-[56px] px-4 justify-center`, pressed && tw`bg-black/5`]}
            >
              {/* ListTile title without a colour -> M3 onSurface of ColorScheme.fromSeed(0xFFF5E6F3) */}
              <AppText weight="semibold" cls="text-sm text-[#1F1A1F]">
                {pool.name}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}
