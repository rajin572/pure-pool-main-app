import { Image } from "expo-image";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import { ImagesLink } from "@/config/images";
import tw from "@/lib/tailwind";
import { AuthButton, Gap } from "./components";
import { AUTH_ROUTES, push } from "./routes";

/** Port of welcome_screen.dart */
export default function WelcomeScreen() {
  return (
    <View style={tw`flex-1 bg-white`}>
      {/* Background pool image */}
      <Image source={ImagesLink.welcomeBackground} contentFit="cover" style={tw`absolute inset-0`} />
      {/* Dark gradient overlay so text/logo stay readable */}
      <GradientView
        direction="vertical"
        colors={["rgba(0,0,0,0.45)", "rgba(0,0,0,0.25)", "rgba(0,0,0,0.55)"]}
        locations={[0, 0.4, 1]}
        cls="absolute inset-0"
      />
      <SafeAreaView style={tw`flex-1`}>
        <View style={tw`px-4 items-center`}>
          <Gap h={46} />
          {/* Logo (white): 1072x928, height 212 */}
          <Image source={ImagesLink.whiteLogo} contentFit="contain" style={{ height: 212, width: (212 * 1072) / 928 }} />
          <Gap h={48} />
          <AuthButton text="Sign Up with Email" onPress={() => push(AUTH_ROUTES.signUp)} textCls="text-[#F1F1F3]" />
          <Gap h={33} />
          <Pressable onPress={() => push(AUTH_ROUTES.signIn)}>
            <AppText weight="bold" cls="text-[16px] text-white">
              {"Already have an account? Sign In"}
            </AppText>
          </Pressable>
          <Gap h={23} />
          <AppText weight="bold" cls="text-[16px] text-white text-center">
            {"By continuing you agree to our Terms & Conditions. We use your data to offer you a personalized experience."}
          </AppText>
        </View>
      </SafeAreaView>
    </View>
  );
}
