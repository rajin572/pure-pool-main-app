import { router } from "expo-router";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import tw from "@/lib/tailwind";
import { PrimaryButton } from "./components";
import { resetPoolRegistration } from "./store";

export default function AllSetScreen() {
  const onGotIt = () => {
    // Flutter goes to sign-in; the customer is already signed in (pending review), so open the app instead
    resetPoolRegistration();
    if (router.canDismiss()) router.dismissAll();
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`flex-1 px-6 items-center`}>
        <View style={{ flex: 4 }} />

        {/* Success icon */}
        <SvgIcon source={ImagesLink.checkIcon} size={91} />

        <View style={tw`h-[22px]`} />

        <AppText weight="bold" cls="text-[28px]">
          {"You're all set"}
        </AppText>

        <View style={tw`h-2`} />

        <AppText cls="text-[17px] text-muted text-center leading-[25.5px]">
          {"Your account is being reviewed by our team. We'll email you as soon as it's active — usually within one business day"}
        </AppText>

        <View style={{ flex: 6 }} />

        <PrimaryButton text="Got It" onPress={onGotIt} />

        <View style={tw`h-8`} />
      </View>
    </SafeAreaView>
  );
}
