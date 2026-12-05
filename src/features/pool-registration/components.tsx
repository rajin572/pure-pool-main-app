import { router } from "expo-router";
import { ReactNode, useState } from "react";
import { ActivityIndicator, KeyboardTypeOptions, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import StepProgressIndicator from "@/components/ui/StepProgressIndicator";
import tw, { colors } from "@/lib/tailwind";
import { FLUTTER_INPUT, FLUTTER_INPUT_ML } from "@/lib/flutterText";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Flutter `Colors.red` */
export const FLUTTER_RED = "#F44336";

/** Scaffold(F9FAFB) > SafeArea > SingleChildScrollView(horizontal: 16) with the 14px top gap, back button, step bar and title. */
export function PageShell({
  children,
  step,
  title,
  subtitle,
  subtitleSize = 15,
  topGapAfterBack = 16,
}: {
  children: ReactNode;
  step?: number;
  title: string;
  subtitle?: string;
  subtitleSize?: number;
  topGapAfterBack?: number;
}) {
  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <ScrollView contentContainerStyle={tw`px-4`} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={tw`h-[14px]`} />
        <BackButton />
        <View style={{ height: topGapAfterBack }} />
        {step ? (
          <>
            <StepProgressIndicator currentStep={step} />
            <View style={tw`h-[18px]`} />
          </>
        ) : null}
        <AppText weight="bold" cls="text-[32px]">
          {title}
        </AppText>
        {subtitle ? (
          <>
            <View style={tw`h-1`} />
            <AppText weight="semibold" cls="text-muted" style={{ fontSize: subtitleSize }}>
              {subtitle}
            </AppText>
          </>
        ) : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** 40x40 gradient circle with arrow_back_ios_new(16). */
export function BackButton() {
  return (
    <Pressable
      onPress={() => {
        if (router.canGoBack()) router.back();
      }}
      style={tw`w-10 h-10`}
    >
      <GradientView cls="w-10 h-10 rounded-full items-center justify-center">
        <FlutterIcon name="arrow-back-ios-new" size={16} color="#FFFFFF" />
      </GradientView>
    </Pressable>
  );
}

export function FieldLabel({ text }: { text: string }) {
  return (
    <AppText weight="semibold" cls="text-sm">
      {text}
    </AppText>
  );
}

export function ErrorText({ text, top = 6 }: { text: string; top?: number }) {
  if (!text) return null;
  return (
    <View style={{ paddingTop: top, paddingLeft: 4 }}>
      <Text style={tw`text-xs text-[#F44336]`}>{text}</Text>
    </View>
  );
}

/** Website "quick checklist" row: a bordered box with a tick square and its label. */
export function CheckRow({ text, checked, onPress }: { text: string; checked: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={tw`flex-row items-center px-[14px] py-3 rounded-xl bg-white border ${checked ? "border-primary" : "border-line"}`}
    >
      {checked ? (
        <GradientView cls="w-5 h-5 rounded-[5px] items-center justify-center">
          <FlutterIcon name="check" size={14} color="#FFFFFF" />
        </GradientView>
      ) : (
        <View style={tw`w-5 h-5 rounded-[5px] border border-[#C9CDD3] bg-white`} />
      )}
      <View style={tw`w-3`} />
      <AppText weight="medium" cls="flex-1 text-sm text-ink-dark">
        {text}
      </AppText>
    </Pressable>
  );
}

/** Full-width 54px gradient button (radius 14) with the 14px white spinner while loading. */
export function PrimaryButton({ text, onPress, loading = false }: { text: string; onPress: () => void; loading?: boolean }) {
  return (
    <Pressable onPress={loading ? undefined : onPress} style={tw`w-full h-[54px]`}>
      <GradientView cls="flex-1 rounded-[14px] items-center justify-center">
        {loading ? (
          <View style={tw`w-[14px] h-[14px] items-center justify-center`}>
            <ActivityIndicator size="small" color="#FFFFFF" style={{ transform: [{ scale: 0.7 }] }} />
          </View>
        ) : (
          <AppText weight="bold" cls="text-white text-base">
            {text}
          </AppText>
        )}
      </GradientView>
    </Pressable>
  );
}

/** Flutter 54px filled TextField (14px default font, border E5E7EB / red on error / primary on focus). */
export function InputField({
  value,
  onChangeText,
  hint,
  error = "",
  keyboardType,
}: {
  value: string;
  onChangeText: (v: string) => void;
  hint: string;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
}) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? FLUTTER_RED : focused ? colors.primary : colors.line;
  return (
    <View>
      {/* Flutter: SizedBox(height: 54) around a TextField whose outlined box is its own 48px, pinned to the top.
          Measured: text starts 19px inside the border (contentPadding 16 + the outline's extra inset). */}
      <View style={tw`h-[54px]`}>
      <View style={[tw`h-12 bg-white rounded-xl border pl-[19px] pr-4 justify-center`, { borderColor }]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={hint}
          placeholderTextColor={colors.placeholder}
          style={[FLUTTER_INPUT, tw`text-sm text-ink-dark p-0`]}
        />
      </View>
      </View>
      <ErrorText text={error} />
    </View>
  );
}

/** Flutter expanding TextField (hint: onest 13 / height 1.4, text: default font 14). Insets measured against the Flutter build. */
export function TextArea({
  value,
  onChangeText,
  hint,
  height,
}: {
  value: string;
  onChangeText: (v: string) => void;
  hint: string;
  height: number;
}) {
  const [focused, setFocused] = useState(false);
  const empty = value.length === 0;
  return (
    <View style={[tw`bg-white rounded-xl border pl-[19px] pr-4 pt-[11px] pb-[14px]`, { height, borderColor: focused ? colors.primary : colors.line }]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline
        textAlignVertical="top"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={hint}
        placeholderTextColor={colors.placeholder}
        style={[FLUTTER_INPUT_ML, [
          tw`flex-1 p-0 text-ink-dark`,
          empty
            ? { fontFamily: "Onest_400Regular", fontSize: 13, lineHeight: 18.2 }
            : { fontSize: 14, lineHeight: 21 },
        ]]}
      />
    </View>
  );
}
