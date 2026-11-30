import { ComponentProps, ReactNode } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import tw from "@/lib/tailwind";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface GradientButtonProps {
  text: string;
  onPress: () => void;
  height?: number;
  /** FlutterIcon name, or an element (e.g. an outlined FlutterIcon glyph, white) */
  icon?: ComponentProps<typeof FlutterIcon>["name"] | ReactNode;
}

const renderIcon = (icon: GradientButtonProps["icon"], size: number, style: object) =>
  typeof icon === "string" ? (
    <FlutterIcon name={icon as ComponentProps<typeof FlutterIcon>["name"]} size={size} color="#FFFFFF" style={style} />
  ) : (
    <View style={style}>{icon}</View>
  );

/** Port of lib/config/gradient_button.dart */
export default function GradientButton({ text, onPress, height = 40, icon }: GradientButtonProps) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [tw`w-full`, { height, opacity: pressed ? 0.85 : 1 }]}>
      <GradientView cls="flex-1 rounded-[10px] items-center justify-center">
        <View style={tw`flex-row items-center`}>
          {icon ? renderIcon(icon, 20, tw`mr-2`) : null}
          <AppText weight="bold" cls="text-white text-sm">
            {text}
          </AppText>
        </View>
      </GradientView>
    </Pressable>
  );
}
