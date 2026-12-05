import { router } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import tw from "@/lib/tailwind";
import { PrimaryButton } from "./components";
import { resetPoolRegistration, usePoolRegistration } from "./store";

/** "What happens next", as on the website's "Application submitted" step. */
const NEXT_STEPS = [
  { icon: "assignment_outlined", tint: "bg-[#DCEBFF]", color: "#1668D6", title: "We review your details", text: "Our Back Office team checks your pool information." },
  { icon: "mail_outline", tint: "bg-[#D8F5E6]", color: "#0E9F6E", title: "You get an email", text: "We write to you as soon as your account is active." },
  { icon: "description_outlined", tint: "bg-[#FDEBC8]", color: "#D97706", title: "We prepare your quote", text: "Your installation quote follows once you're approved." },
];

export default function AllSetScreen() {
  const s = usePoolRegistration();

  // Flutter goes to sign-in; the customer is already signed in (pending review), so open the app instead.
  const finish = (then?: () => void) => {
    resetPoolRegistration();
    if (router.canDismiss()) router.dismissAll();
    router.replace("/(tabs)");
    then?.();
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <ScrollView contentContainerStyle={tw`px-6 pt-10 items-center`} showsVerticalScrollIndicator={false}>
        <SvgIcon source={ImagesLink.checkIcon} size={91} />

        <View style={tw`h-[22px]`} />

        <AppText weight="bold" cls="text-[28px] text-center">
          Application submitted
        </AppText>

        <View style={tw`h-2`} />

        <AppText cls="text-[16px] text-muted text-center leading-[24px]">
          {s.submitMessage || "Your account is being reviewed by our team. We will email you as soon as it is active."}
        </AppText>

        <View style={tw`h-6`} />

        <View style={tw`w-full gap-3`}>
          {NEXT_STEPS.map((step) => (
            <View key={step.title} style={tw`flex-row items-center p-[14px] rounded-2xl bg-white border border-line`}>
              <View style={tw`w-10 h-10 rounded-xl items-center justify-center ${step.tint}`}>
                <FlutterIcon name={step.icon} size={20} color={step.color} />
              </View>
              <View style={tw`w-3`} />
              <View style={tw`flex-1`}>
                <AppText weight="bold" cls="text-sm text-ink">
                  {step.title}
                </AppText>
                <AppText weight="medium" cls="text-xs text-muted">
                  {step.text}
                </AppText>
              </View>
            </View>
          ))}
        </View>

        <View style={tw`h-7`} />

        <PrimaryButton text="View My Pool" onPress={() => finish()} />

        <View style={tw`h-3`} />

        <Pressable
          onPress={() => finish(() => router.push("/(main)/my-pools"))}
          style={tw`w-full h-[54px] rounded-[14px] bg-white border border-line items-center justify-center`}
        >
          <AppText weight="bold" cls="text-base text-ink">
            Pool Settings
          </AppText>
        </Pressable>

        <View style={tw`h-8`} />
      </ScrollView>
    </SafeAreaView>
  );
}
