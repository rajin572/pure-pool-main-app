import { useState } from "react";
import { ScrollView, Switch, View } from "react-native";
import { useGetMeQuery, useUpdateMeMutation } from "@/api/authApi";
import type { NotificationPreferences } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import { getErrorMessage } from "@/lib/errors";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg } from "@/lib/toast";
import SubScreen from "../components/SubScreen";

type Key = keyof NotificationPreferences;

const SECTIONS: { title: string; items: { key: Key; label: string; hint: string }[] }[] = [
  {
    title: "CHANNELS",
    items: [
      { key: "email", label: "Email", hint: "Receive updates by email" },
      { key: "push", label: "Push notifications", hint: "Alerts on this device" },
    ],
  },
  {
    title: "ALERTS",
    items: [
      { key: "visitReminders", label: "Visit reminders", hint: "Before a scheduled pool visit" },
      { key: "reports", label: "Visit reports", hint: "When a service report is ready" },
      { key: "billing", label: "Billing", hint: "Invoices and payment reminders" },
    ],
  },
];

/**
 * screen/notification_settings_screen.dart was an empty header in the Flutter design; built in the app's own style
 * (Profile menu cards). Keys and the merge-on-save behaviour are the backend's `notificationPreferences`.
 */
export default function NotificationSettingsScreen() {
  const { data, isLoading, error, refetch } = useGetMeQuery();
  const [updateMe] = useUpdateMeMutation();
  // value shown right after a tap (the saved preferences come back with the refetched profile)
  const [local, setLocal] = useState<NotificationPreferences>({});
  const saved = data?.data.notificationPreferences;
  // the backend defaults every preference to on
  const valueOf = (key: Key) => local[key] ?? saved?.[key] ?? true;

  const toggle = async (key: Key, value: boolean) => {
    setLocal((l) => ({ ...l, [key]: value }));
    try {
      await updateMe({ notificationPreferences: { [key]: value } }).unwrap();
    } catch (e) {
      setLocal((l) => {
        const next = { ...l };
        delete next[key];
        return next;
      });
      errorMsg("Error", getErrorMessage(e));
    }
  };

  return (
    <SubScreen title="Notifications">
      <QueryState isLoading={isLoading} error={error} onRetry={refetch}>
        <ScrollView style={tw`flex-1`} contentContainerStyle={tw`px-4 pt-4 pb-6`}>
          {SECTIONS.map((section) => (
            <View key={section.title} style={tw`pb-3`}>
              <AppText weight="semibold" cls="text-xs text-muted" style={{ letterSpacing: 0.3 }}>
                {section.title}
              </AppText>
              <View style={tw`h-1.5`} />
              <View style={tw`bg-white rounded-[14px] border border-line`}>
                {section.items.map((item, i) => (
                  <View key={item.key}>
                    {i > 0 ? <View style={tw`h-px mx-3 bg-line`} /> : null}
                    <View style={tw`px-3 py-3 flex-row items-center`}>
                      <View style={tw`flex-1`}>
                        <AppText weight="bold" cls="text-sm text-ink">
                          {item.label}
                        </AppText>
                        <AppText weight="medium" cls="text-xs text-muted mt-0.5">
                          {item.hint}
                        </AppText>
                      </View>
                      <Switch
                        value={valueOf(item.key)}
                        onValueChange={(v) => toggle(item.key, v)}
                        trackColor={{ false: colors.line, true: colors.primary }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      </QueryState>
    </SubScreen>
  );
}
