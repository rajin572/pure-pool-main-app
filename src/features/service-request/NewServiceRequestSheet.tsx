import { router } from "expo-router";
import { Fragment } from "react";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import SvgIcon from "@/components/ui/SvgIcon";
import tw, { colors } from "@/lib/tailwind";
import { SERVICE_CATEGORIES, ServiceCategory } from "./serviceRequestData";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface Props {
  visible: boolean;
  onClose: () => void;
}

/** Port of service_request/widgets/new_service_request_sheet.dart (Get.bottomSheet -> transparent slide Modal). */
export default function NewServiceRequestSheet({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();

  // ServiceRequestController.openCategory: close the sheet, then open the form (form state starts fresh).
  const openCategory = (category: ServiceCategory) => {
    onClose();
    router.push({ pathname: "/(main)/service-request-form", params: { categoryId: category.id } });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={tw`flex-1 justify-end`}>
        <Pressable style={tw`absolute left-0 right-0 top-0 bottom-0 bg-black/54`} onPress={onClose} />
        <View style={[tw`bg-white rounded-t-[28px] px-4`, { paddingBottom: insets.bottom + 20 }]}>
          {/* Drag handle + close button */}
          <View style={tw`w-full h-[18px]`}>
            <View style={tw`items-center justify-center h-full`}>
              <View style={tw`w-10 h-1 bg-line-strong rounded-sm`} />
            </View>
            <Pressable
              onPress={onClose}
              style={tw`absolute right-0 top-4 w-9 h-9 rounded-full border border-line items-center justify-center`}
            >
              <FlutterIcon name="close" size={18} color={colors.ink} />
            </Pressable>
          </View>
          <View style={tw`h-7`} />
          <AppText weight="bold" cls="text-2xl text-ink">
            New service request
          </AppText>
          <AppText weight="medium" cls="text-[15px] text-muted">
            Select the category of your request
          </AppText>
          <View style={tw`h-2.5`} />
          {SERVICE_CATEGORIES.map((category, i) => (
            <Fragment key={category.id}>
              <Pressable
                onPress={() => openCategory(category)}
                style={({ pressed }) => [tw`py-2.5 flex-row items-start`, pressed && tw`bg-black/5`]}
              >
                <GradientView
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  cls="w-10 h-10 rounded-xl items-center justify-center"
                >
                  <SvgIcon source={category.iconAsset} size={24} tintColor="#FFFFFF" />
                </GradientView>
                <View style={tw`w-2`} />
                <View style={tw`flex-1`}>
                  <AppText weight="bold" cls="text-base text-ink">
                    {category.title}
                  </AppText>
                  <AppText cls="text-sm text-muted">{category.subtitle}</AppText>
                </View>
              </Pressable>
              {i !== SERVICE_CATEGORIES.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
            </Fragment>
          ))}
        </View>
      </View>
    </Modal>
  );
}
