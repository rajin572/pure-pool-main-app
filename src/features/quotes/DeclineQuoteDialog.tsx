import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from "react-native";
import type { QuoteDeclineReason } from "@/api/quoteTypes";
import { AppText, fontFamily } from "@/components/ui/AppText";
import { FLUTTER_INPUT_ML } from "@/lib/flutterText";
import tw, { colors } from "@/lib/tailwind";
import DialogShell from "@/features/profile/components/DialogShell";
import { DECLINE_REASONS } from "./quoteView";

interface Props {
  visible: boolean;
  /** formatted "valid until" date, shown in the reopen hint */
  validUntil?: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: (reason: QuoteDeclineReason | undefined, note: string) => void;
}

/** Decline dialog in the style of the Delete account dialog; options and wording follow the website's decline modal. */
export default function DeclineQuoteDialog({ visible, validUntil, isSubmitting, onCancel, onConfirm }: Props) {
  const [reason, setReason] = useState<QuoteDeclineReason | undefined>();
  const [note, setNote] = useState("");
  const [focused, setFocused] = useState(false);

  return (
    <DialogShell visible={visible} onDismiss={onCancel} barrierDismissible={false}>
      <ScrollView contentContainerStyle={tw`pt-6 px-5 pb-5`} keyboardShouldPersistTaps="handled" bounces={false}>
        <AppText weight="bold" cls="text-xl text-ink">
          Decline this quote?
        </AppText>
        <AppText weight="medium" cls="text-sm text-muted mt-2">
          {`Let us know why, it helps us quote better next time.${validUntil ? ` You can reopen this quote until ${validUntil}.` : ""}`}
        </AppText>

        <View style={tw`mt-4 gap-2`}>
          {DECLINE_REASONS.map((r) => {
            const selected = reason === r.value;
            return (
              <Pressable
                key={r.value}
                disabled={isSubmitting}
                onPress={() => setReason(selected ? undefined : r.value)}
                style={tw`h-11 px-3 rounded-[10px] border flex-row items-center ${selected ? "bg-primary-soft border-primary" : "bg-white border-line"}`}
              >
                <View
                  style={tw`w-[18px] h-[18px] rounded-full border-2 items-center justify-center ${selected ? "border-primary" : "border-line-strong"}`}
                >
                  {selected ? <View style={tw`w-2 h-2 rounded-full bg-primary`} /> : null}
                </View>
                <AppText weight={selected ? "bold" : "medium"} cls={`ml-3 text-[13px] ${selected ? "text-primary" : "text-ink"}`}>
                  {r.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <AppText weight="semibold" cls="text-[13px] text-ink mt-4">
          Anything else? (optional)
        </AppText>
        <View
          style={[tw`mt-1.5 h-[90px] p-3 bg-white rounded-[10px] border`, { borderColor: focused ? colors.primary : colors.line }]}
        >
          <TextInput
            value={note}
            onChangeText={setNote}
            editable={!isSubmitting}
            multiline
            maxLength={2000}
            textAlignVertical="top"
            placeholder="Tell us a bit more"
            placeholderTextColor={colors.placeholder}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[FLUTTER_INPUT_ML, [
              tw`flex-1 p-0 text-[13px] text-ink`,
              { fontFamily: fontFamily(note ? "medium" : "regular"), lineHeight: 20 },
            ]]}
          />
        </View>

        <View style={tw`flex-row mt-5`}>
          <Pressable
            disabled={isSubmitting}
            onPress={onCancel}
            style={tw`flex-1 h-[46px] rounded-xl border border-line items-center justify-center`}
          >
            <AppText weight="bold" cls="text-sm text-ink">
              Keep it for now
            </AppText>
          </Pressable>
          <View style={tw`w-3`} />
          <Pressable
            disabled={isSubmitting}
            onPress={() => onConfirm(reason, note.trim())}
            style={[tw`flex-1 h-[46px] rounded-xl items-center justify-center`, { backgroundColor: colors.danger }]}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <AppText weight="bold" cls="text-sm text-white">
                Decline quote
              </AppText>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </DialogShell>
  );
}
