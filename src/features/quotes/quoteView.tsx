import { ComponentProps } from "react";
import { View } from "react-native";
import type { Quote, QuoteDeclineReason, QuoteKind, QuoteStatus } from "@/api/quoteTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import tw from "@/lib/tailwind";

export const KIND_LABEL: Record<QuoteKind, string> = {
  INSTALLATION: "Installation",
  REPAIR: "Repair",
  EXTRA: "Extra work",
  OTHER: "Other",
};

/** Same options as the website's decline modal (backend enum `declineReason`). */
export const DECLINE_REASONS: { label: string; value: QuoteDeclineReason }[] = [
  { label: "Too expensive", value: "TOO_EXPENSIVE" },
  { label: "I'm getting another quote", value: "ANOTHER_QUOTE" },
  { label: "Not needed right now", value: "NOT_NEEDED_NOW" },
  { label: "I'd like to discuss it first", value: "DISCUSS_FIRST" },
  { label: "Other", value: "OTHER" },
];

export const declineReasonLabel = (value?: string) => DECLINE_REASONS.find((r) => r.value === value)?.label ?? value;

export const quoteTitle = (q: Quote) => q.title || KIND_LABEL[q.kind] || q.kind;
export const poolName = (q: Quote) => (q.poolId && typeof q.poolId === "object" ? q.poolId.name : undefined);

/** "€120.00" (EUR is the only currency the backend issues; others keep their ISO code). */
export const money = (value?: number | null, currency = "EUR") => {
  const n = Number(value ?? 0).toFixed(2);
  return currency === "EUR" ? `€${n}` : `${currency} ${n}`;
};

/** "3 days left", "Expires today", "Expired"; empty when the quote has no deadline. */
export const daysLeftText = (daysLeft: number | null | undefined) => {
  if (daysLeft === null || daysLeft === undefined) return "";
  if (daysLeft < 0) return "Expired";
  if (daysLeft === 0) return "Expires today";
  return `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`;
};

const STATUS: Record<QuoteStatus, { color: string; icon: ComponentProps<typeof FlutterIcon>["name"]; text: string }> = {
  SENT: { color: "#EF9A3C", icon: "hourglass-top", text: "Awaiting your decision" },
  ACCEPTED: { color: "#22C55E", icon: "check-circle", text: "Accepted" },
  DECLINED: { color: "#E5484D", icon: "cancel", text: "Declined" },
  EXPIRED: { color: "#8C929C", icon: "access-time", text: "Expired" },
  CANCELLED: { color: "#8C929C", icon: "cancel", text: "Cancelled" },
};

/** Status chip in the style of the My requests badge. */
export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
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
