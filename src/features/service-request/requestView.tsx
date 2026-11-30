import { ComponentProps } from "react";
import { View } from "react-native";
import type { ServiceRequest, ServiceRequestCustomerStatus, ServiceRequestUrgency } from "@/api/serviceRequestTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import tw from "@/lib/tailwind";

/** Backend `customerStatus` -> the My requests badge. SCHEDULED has no badge in the design: it uses the in-progress style (D-09). */
const STATUS: Record<ServiceRequestCustomerStatus, { color: string; icon: ComponentProps<typeof FlutterIcon>["name"]; text: string }> = {
  IN_PROGRESS: { color: "#EF9A3C", icon: "autorenew", text: "In progress" },
  SCHEDULED: { color: "#EF9A3C", icon: "autorenew", text: "Scheduled" },
  SUBMITTED: { color: "#21B8E0", icon: "hourglass-top", text: "Submitted" },
  COMPLETED: { color: "#22C55E", icon: "check-circle", text: "Resolved" },
  CANCELLED: { color: "#E5484D", icon: "cancel", text: "Cancelled" },
};

export function RequestStatusBadge({ status }: { status: ServiceRequestCustomerStatus }) {
  const { color, icon, text } = STATUS[status] ?? { color: "#8C929C", icon: "info-outline", text: status };
  return (
    <View style={[tw`px-2 py-1 rounded-[20px] flex-row items-center`, { backgroundColor: color }]}>
      <FlutterIcon name={icon} size={12} color="#FFFFFF" />
      <View style={tw`w-1`} />
      <AppText weight="bold" cls="text-[11px] text-white">
        {text}
      </AppText>
    </View>
  );
}

export const URGENCY_LABEL: Record<ServiceRequestUrgency, string> = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
  URGENT: "Urgent",
  EMERGENCY: "Emergency",
};

export const requestTitle = (r: ServiceRequest) => r.title || r.kind;
export const requestPoolName = (r: ServiceRequest) => r.poolId?.name;
