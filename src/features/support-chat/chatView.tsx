import { Image } from "expo-image";
import { Linking, Pressable, View } from "react-native";
import type { ChatMessage, ChatUser } from "@/api/supportTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { GradientView } from "@/components/ui/Gradient";
import { assetUrl } from "@/lib/asset";
import { formatDayMonthYear } from "@/lib/format";
import tw from "@/lib/tailwind";
import { Previewable } from "@/components/ui/ImageViewer";

const GREY = "#9CA3AF";
/** Same gradient as the technician app's chat bubbles (reversed brand gradient) */
export const BUBBLE_GRADIENT = {
  colors: ["#1668D6", "#21B8E0"] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};

export const senderIdOf = (m: ChatMessage) => (typeof m.senderId === "string" ? m.senderId : m.senderId?._id);
const senderOf = (m: ChatMessage): ChatUser | null => (m.senderId && typeof m.senderId === "object" ? m.senderId : null);

const pad = (n: number) => String(n).padStart(2, "0");
const timeOf = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const dayKey = (iso: string) => new Date(iso).toDateString();
export const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "Today";
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  return d.toDateString() === yesterday.toDateString() ? "Yesterday" : formatDayMonthYear(iso);
};

export function DateSeparator({ label }: { label: string }) {
  return (
    <View style={tw`py-[14px] flex-row items-center`}>
      <View style={tw`flex-1 h-px bg-line`} />
      <View style={tw`px-3`}>
        <AppText weight="semibold" cls="text-xs text-ink">
          {label}
        </AppText>
      </View>
      <View style={tw`flex-1 h-px bg-line`} />
    </View>
  );
}

function Attachment({ url }: { url: string }) {
  const src = assetUrl(url);
  if (/\.pdf($|\?)/i.test(url)) {
    return (
      <Pressable onPress={() => src && Linking.openURL(src).catch(() => {})} style={tw`mt-1 flex-row items-center`}>
        <FlutterIcon name="description_outlined" size={18} color="#1668D6" />
        <AppText weight="semibold" cls="ml-1 text-xs text-primary">
          Open document
        </AppText>
      </Pressable>
    );
  }
  return (
    <Previewable uri={src}>
      <Image source={{ uri: src }} style={tw`mt-1 w-full h-[150px] rounded-lg bg-line`} contentFit="cover" />
    </Previewable>
  );
}

/** SYSTEM rows (the hand-over banner is written for the office), shown to the customer as a plain status line */
export function SystemNote({ text }: { text: string }) {
  return (
    <View style={tw`pb-[14px] items-center`}>
      <AppText weight="medium" cls="text-xs text-center" style={{ color: GREY }}>
        {text}
      </AppText>
    </View>
  );
}

interface BubbleProps {
  msg?: ChatMessage;
  /** a message still being sent (own, text only) */
  pendingText?: string;
  isMe: boolean;
}

/** Text bubble in the technician app's chat look: own = gradient, others = white with a border. */
export function MessageBubble({ msg, pendingText, isMe }: BubbleProps) {
  const text = msg?.text ?? pendingText ?? "";
  const color = isMe ? "rgba(255,255,255,0.7)" : GREY;
  const name = !isMe && msg ? (msg.source === "AI" ? "Assistant" : senderOf(msg)?.name) : undefined;
  const readByOther = !!msg && (msg.readBy ?? []).length > 1;

  const inner = (
    <>
      {name ? (
        <AppText weight="bold" cls="text-[11px] text-primary mb-1">
          {name}
        </AppText>
      ) : null}
      <AppText weight="medium" cls="text-sm" style={{ lineHeight: 19.6, color: isMe ? "#FFFFFF" : "#313233" }}>
        {text}
      </AppText>
      {msg?.attachments?.map((u) => <Attachment key={u} url={u} />)}
      <View style={tw`mt-[6px] flex-row items-center self-end`}>
        <AppText weight="medium" cls="text-[11px]" style={{ color }}>
          {msg ? timeOf(msg.createdAt) : "Sending..."}
        </AppText>
        {isMe && readByOther ? (
          <View style={tw`ml-1`}>
            <FlutterIcon name="done_all" size={14} color={color} />
          </View>
        ) : null}
      </View>
    </>
  );

  return (
    <View style={[tw`pb-[14px]`, isMe ? tw`items-end` : tw`items-start`]}>
      {isMe ? (
        <GradientView {...BUBBLE_GRADIENT} cls="max-w-[85%] px-[14px] py-3 rounded-xl">
          {inner}
        </GradientView>
      ) : (
        <View style={tw`max-w-[85%] px-[14px] py-3 bg-white rounded-xl border border-line`}>{inner}</View>
      )}
    </View>
  );
}
