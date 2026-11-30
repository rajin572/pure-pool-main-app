import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useGetMeQuery, useUpdateMeMutation } from "@/api/authApi";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import { getErrorMessage } from "@/lib/errors";
import tw from "@/lib/tailwind";
import { errorMsg, successMsg } from "@/lib/toast";
import SubScreen from "../components/SubScreen";
import { LANGUAGE_LOCALE, LANGUAGES, languageOf } from "../data";

/** Port of screen/language_screen.dart + controller/language_controller.dart (PATCH /auth/me { preferredLocale }) */
export default function LanguageScreen() {
  const { data, isLoading, error, refetch } = useGetMeQuery();
  const [updateMe] = useUpdateMeMutation();
  const [saving, setSaving] = useState(false);
  const selected = languageOf(data?.data.preferredLocale);

  const choose = async (lang: string) => {
    if (saving || lang === selected) return;
    setSaving(true);
    try {
      await updateMe({ preferredLocale: LANGUAGE_LOCALE[lang] }).unwrap();
      successMsg("Language updated", lang);
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SubScreen title="Language">
      <QueryState isLoading={isLoading} error={error} onRetry={refetch}>
        <ScrollView style={tw`flex-1`} contentContainerStyle={tw`px-4 pt-4 pb-6`}>
          {LANGUAGES.map((lang) => {
            const isSelected = lang === selected;
            return (
              <Pressable key={lang} onPress={() => choose(lang)} style={tw`py-[10px] px-1 rounded-lg flex-row items-center`}>
                <View
                  style={[
                    tw`w-[18px] h-[18px] rounded-full items-center justify-center`,
                    { borderWidth: isSelected ? 2 : 1.5, borderColor: isSelected ? "#1668D6" : "#D1D5DB" },
                  ]}
                >
                  {isSelected ? <View style={tw`w-2 h-2 rounded-full bg-primary`} /> : null}
                </View>
                <AppText weight="semibold" cls="ml-3 text-sm text-ink">
                  {lang}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      </QueryState>
    </SubScreen>
  );
}
