import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetPoolQuery, useGetPoolsQuery } from "@/api/poolApi";
import { AppText } from "@/components/ui/AppText";
import ScreenHeader from "@/components/ui/ScreenHeader";
import tw from "@/lib/tailwind";
import ChatThread from "./ChatThread";
import type { ChatMode } from "./useThread";

const LABELS: Record<ChatMode, string> = { assistant: "Assistant", office: "Support team", technician: "Technician" };

/**
 * The technician the customer may message: the one on the next visit of the Home pool (`GET /pools/:id` →
 * `nextVisit.technicianId`). The backend only allows a technician chat when a visit links both, which that is.
 */
function useTechnician() {
  const pools = useGetPoolsQuery();
  const pool = pools.data?.data[0];
  const details = useGetPoolQuery(pool?._id ?? "", { skip: !pool });
  const t = details.data?.data.nextVisit?.technicianId;
  return t?._id ? { id: t._id, name: t.name } : null;
}

/** New screen (task 11 CA, D-09): support chat opened from the floating chat button. */
export default function SupportChatScreen() {
  const params = useLocalSearchParams<{ mode?: ChatMode }>();
  const technician = useTechnician();
  const [mode, setMode] = useState<ChatMode>(params.mode && LABELS[params.mode] ? params.mode : "assistant");

  const modes = useMemo<ChatMode[]>(() => (technician ? ["assistant", "office", "technician"] : ["assistant", "office"]), [technician]);
  const active = modes.includes(mode) ? mode : "assistant";

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`pt-3 px-4`}>
        <ScreenHeader title="Support" />
      </View>
      <View style={tw`px-4 pt-4 pb-2`}>
        <View style={tw`p-1 bg-[#F0F1F3] rounded-[14px] border border-line flex-row`}>
          {modes.map((m) => {
            const selected = active === m;
            return (
              <Pressable key={m} onPress={() => setMode(m)} style={tw`flex-1`}>
                <View
                  style={[
                    tw`h-10 items-center justify-center`,
                    selected && tw`bg-white rounded-[10px]`,
                    selected && { shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 1.5, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
                  ]}
                >
                  <AppText weight="bold" cls={`text-[13px] ${selected ? "text-ink" : "text-nav-muted"}`}>
                    {LABELS[m]}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
      <ChatThread key={active} mode={active} technicianId={technician?.id} />
    </SafeAreaView>
  );
}

