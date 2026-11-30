import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import FloatingTabBar from "@/components/navigation/FloatingTabBar";
import RealtimeBridge from "@/features/realtime/RealtimeBridge";
import { colors } from "@/lib/tailwind";

/**
 * Port of NavigationBar.dart (IndexedStack of Home / History / Payments / Profile).
 * The tab bar floats over the screens, so each screen keeps its own bottom padding like in Flutter.
 */
export default function TabsLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <RealtimeBridge />
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          animation: "none",
          sceneStyle: { backgroundColor: colors.screen },
          tabBarStyle: { position: "absolute" },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="history" options={{ title: "History" }} />
        <Tabs.Screen name="payments" options={{ title: "Payments" }} />
        <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      </Tabs>
    </>
  );
}
