import { View } from "react-native";
import type { ContractDisplayStatus } from "@/api/contractTypes";
import { AppText } from "@/components/ui/AppText";
import tw from "@/lib/tailwind";
import { STATUS_BADGE } from "./contractView";

export default function ContractStatusBadge({ status }: { status: ContractDisplayStatus }) {
  const { color, text } = STATUS_BADGE[status] ?? { color: "#8C929C", text: status };
  return (
    <View style={[tw`px-2 py-1 rounded-[20px] self-start`, { backgroundColor: color }]}>
      <AppText weight="bold" cls="text-[11px] text-white">
        {text}
      </AppText>
    </View>
  );
}
