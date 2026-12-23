import { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import type { WarrantyClaim, WarrantyClaimStatus } from "@/api/warrantyTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { formatDayMonthYear } from "@/lib/format";
import tw from "@/lib/tailwind";

/** Customer labels of the claim statuses. */
const STATUS: Record<WarrantyClaimStatus, { color: string; icon: ComponentProps<typeof FlutterIcon>["name"]; text: string }> = {
  OPEN: { color: "#21B8E0", icon: "hourglass-top", text: "Received" },
  IN_REVIEW: { color: "#EF9A3C", icon: "autorenew", text: "Under review" },
  APPROVED: { color: "#22C55E", icon: "check-circle", text: "Approved" },
  REJECTED: { color: "#E5484D", icon: "cancel", text: "Not covered" },
  RESOLVED: { color: "#1668D6", icon: "done-all", text: "Resolved" },
};

export const statusText = (status: WarrantyClaimStatus) => STATUS[status]?.text ?? status;

/** Status chip in the style of the My requests badge. */
export function ClaimStatusBadge({ status }: { status: WarrantyClaimStatus }) {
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

/** "In warranty until 15 Nov 2029" / "Warranty expired" / "Warranty to be checked" */
export function warrantyText(within: boolean | null | undefined, endsAt?: string) {
  if (within === true) {
    const end = formatDayMonthYear(endsAt);
    return end ? `In warranty until ${end}` : "In warranty";
  }
  if (within === false) return "Warranty expired";
  return "Warranty to be checked";
}

export const warrantyColor = (within: boolean | null | undefined) =>
  within === true ? "#22C55E" : within === false ? "#E5484D" : "#8C929C";

/** Warranty chip: solid colour, diamond icon, white text (same look as the pool detail equipment badge). */
export function WarrantyChip({ within, endsAt }: { within: boolean | null | undefined; endsAt?: string }) {
  return (
    <View style={[tw`self-start px-2.5 py-1.5 rounded-md flex-row items-center`, { backgroundColor: warrantyColor(within) }]}>
      <FlutterIcon name="diamond" size={10} color="#FFFFFF" />
      <View style={tw`w-1`} />
      <AppText weight="bold" cls="text-[11px] text-white">
        {warrantyText(within, endsAt)}
      </AppText>
    </View>
  );
}

/** "15 Nov 2026, 14:30" (device time zone) */
export const dateTime = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${formatDayMonthYear(d)}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export const claimPoolName = (c: WarrantyClaim) => (c.poolId && typeof c.poolId === "object" ? c.poolId.name : undefined);

/** Segmented control in the style of the Payments tabs. */
export function Segmented({ options, selected, onSelect }: { options: string[]; selected: number; onSelect: (i: number) => void }) {
  return (
    <View style={tw`p-1 bg-[#F0F1F3] rounded-[14px] border border-line flex-row`}>
      {options.map((label, i) => {
        const on = selected === i;
        return (
          <Pressable key={label} onPress={() => onSelect(i)} style={tw`flex-1`}>
            <View
              style={[
                tw`h-10 items-center justify-center`,
                on && tw`bg-white rounded-[10px]`,
                on && { shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 1.5, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
              ]}
            >
              <AppText weight="bold" cls={`text-[13px] ${on ? "text-ink" : "text-nav-muted"}`}>
                {label}
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Pool chips (shown only when the customer has more than one pool). */
export function PoolChips({ pools, selectedId, onSelect }: { pools: { _id: string; name?: string }[]; selectedId?: string; onSelect: (id: string) => void }) {
  return (
    <View style={tw`flex-row flex-wrap`}>
      {pools.map((p) => {
        const on = p._id === selectedId;
        return (
          <Pressable key={p._id} onPress={() => onSelect(p._id)} style={tw`mr-2 mb-2`}>
            <View style={tw`h-9 px-3 rounded-[10px] items-center justify-center ${on ? "bg-primary" : "bg-white border border-line"}`}>
              <AppText weight="bold" cls={`text-xs ${on ? "text-white" : "text-ink"}`}>
                {p.name ?? "Pool"}
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
