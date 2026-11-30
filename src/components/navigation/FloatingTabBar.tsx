import { type Href, router, type Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { GradientText, GradientView } from "@/components/ui/Gradient";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import tw from "@/lib/tailwind";

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

const ITEMS: Record<string, { label: string; icon: number; activeIcon: number }> = {
  index: { label: "Home", icon: ImagesLink.home, activeIcon: ImagesLink.homeActive },
  history: { label: "History", icon: ImagesLink.history, activeIcon: ImagesLink.historyActive },
  payments: { label: "Payments", icon: ImagesLink.payments, activeIcon: ImagesLink.paymentsActive },
  profile: { label: "Profile", icon: ImagesLink.profile, activeIcon: ImagesLink.profileActive },
};

/**
 * Port of feature/navigation_bar/NavigationBar.dart: floating pill nav (16px side inset, 32px from the
 * bottom, 68px tall) plus the gradient chat FAB (58px) sitting 16px above it on the right.
 */
export default function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  return (
    <View pointerEvents="box-none" style={tw`absolute left-0 right-0 bottom-0 top-0`}>
      {/* Floating chat FAB (Flutter: onPressed TODO) -> support chat (new screen, task 11 CA) */}
      <Pressable onPress={() => router.push("/(main)/support-chat" as Href)} accessibilityLabel="Support chat" style={tw`absolute right-4 bottom-[112px] w-[58px] h-[58px]`}>
        <GradientView cls="flex-1 rounded-full items-center justify-center">
          <SvgIcon source={ImagesLink.chat} size={22} tintColor="#FFFFFF" />
        </GradientView>
      </Pressable>

      <GradientView
        direction="vertical"
        colors={["#F3F4F6", "#FFFFFF"]}
        cls="absolute left-4 right-4 bottom-8 h-[68px] p-1 rounded-full border border-nav-line flex-row"
      >
        {state.routes.map((route, index) => {
          const item = ITEMS[route.name];
          if (!item) return null;
          const active = state.index === index;
          const onPress = () => {
            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!active && !event.defaultPrevented) navigation.navigate(route.name, route.params);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                tw`flex-1 p-2 items-center justify-center rounded-full`,
                active && tw`bg-white border border-nav-line`,
                active && {
                  shadowColor: "#000",
                  shadowOpacity: 0.03,
                  shadowRadius: 1,
                  shadowOffset: { width: 0, height: 1 },
                  elevation: 1,
                },
              ]}
            >
              {/* nav SVGs are 28x28 (Flutter SvgPicture renders at intrinsic size) */}
              <SvgIcon source={active ? item.activeIcon : item.icon} size={28} />
              {active ? (
                <GradientText weight="bold" cls="text-xs" maxFontSizeMultiplier={1.1}>
                  {item.label}
                </GradientText>
              ) : (
                <AppText weight="bold" cls="text-xs text-nav-muted" maxFontSizeMultiplier={1.1}>
                  {item.label}
                </AppText>
              )}
            </Pressable>
          );
        })}
      </GradientView>
    </View>
  );
}
