import { Modal, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import tw, { colors } from "@/lib/tailwind";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface Props {
  visible: boolean;
  reference: string;
  onDone: () => void;
}

/** Port of service_request/widgets/request_submitted_dialog.dart (non-dismissible dialog -> transparent fade Modal). */
export default function RequestSubmittedDialog({ visible, reference, onDone }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View style={tw`flex-1 bg-black/54 justify-center px-4`}>
        <View
          style={[
            tw`bg-white rounded-xl pt-6 px-5 pb-5 items-center`
          ]}
        >
          <View style={tw`w-10 h-10 rounded-full bg-[#D9F5E5] items-center justify-center`}>
            <FlutterIcon name="check" size={20} color={colors.success} />
          </View>
          <View style={tw`h-4`} />
          <AppText weight="bold" cls="text-[22px] text-ink">
            Request submitted
          </AppText>
          <View style={tw`h-2`} />
          <AppText weight="medium" cls="text-sm text-ink text-center leading-[19.6px]">
            Your technical assistance request has been sent to the Back Office for review.
          </AppText>
          <View style={tw`h-2`} />
          <AppText weight="medium" cls="text-sm text-body">
            {"Reference: "}
            <AppText weight="bold" cls="text-sm text-body">
              {reference}
            </AppText>
          </AppText>
          <View style={tw`h-5`} />
          <GradientButton text="Done" height={46} onPress={onDone} />
        </View>
      </View>
    </Modal>
  );
}
