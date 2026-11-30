import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import tw from "@/lib/tailwind";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
}

/** Port of lib/config/screen_header.dart - centred title + round gradient back button (36px). */
export default function ScreenHeader({ title, onBack }: ScreenHeaderProps) {
  const goBack = () => {
    if (onBack) return onBack();
    if (router.canGoBack()) router.back();
  };

  return (
    <View style={tw`h-9 justify-center`}>
      <View style={tw`px-11`}>
        <AppText weight="bold" cls="text-xl text-ink text-center" numberOfLines={1}>
          {title}
        </AppText>
      </View>
      <Pressable onPress={goBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="Go back" style={tw`absolute left-0`}>
        <GradientView cls="w-9 h-9 rounded-full items-center justify-center">
          <FlutterIcon name="chevron-left" size={22} color="#FFFFFF" />
        </GradientView>
      </Pressable>
    </View>
  );
}
