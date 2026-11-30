import { ReactNode } from "react";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import tw, { colors } from "@/lib/tailwind";
import SubScreen from "../components/SubScreen";
import { errorMsg } from "@/lib/toast";
import { CONTACT, contactLinks } from "../data";
import FlutterIcon from "@/components/ui/FlutterIcon";

const SectionTitle = ({ text }: { text: string }) => (
  <AppText weight="bold" cls="text-base text-primary">
    {text}
  </AppText>
);

const Divider = () => <View style={tw`h-px bg-line`} />;

interface RowProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonColor: string;
  onTap: () => void;
}

const ContactRow = ({ icon, title, subtitle, buttonText, buttonColor, onTap }: RowProps) => (
  <View style={tw`px-3 py-[10px] flex-row items-center`}>
    <View style={tw`w-5 h-5`}>{icon}</View>
    <View style={tw`flex-1 ml-[10px]`}>
      <AppText weight="bold" cls="text-xs text-ink">
        {title}
      </AppText>
      <AppText weight="medium" cls="text-[10px] text-muted mt-0.5">
        {subtitle}
      </AppText>
    </View>
    <Pressable onPress={onTap} style={[tw`w-16 h-[26px] rounded-md items-center justify-center`, { backgroundColor: buttonColor }]}>
      <AppText weight="bold" cls="text-[10px] text-white">
        {buttonText}
      </AppText>
    </Pressable>
  </View>
);

/** Port of screen/contact_us_screen.dart + controller/contact_us_controller.dart */
export default function ContactUsScreen() {
  // Flutter url_launcher: device intents, no endpoint
  const open = (url: string, failed: string) => Linking.openURL(url).catch(() => errorMsg(failed));
  const onCall = () => open(contactLinks.call, "Could not open the phone app.");
  const onChat = () => open(contactLinks.whatsapp, "Could not open WhatsApp.");
  const onEmail = () => open(contactLinks.email, "Could not open the mail app.");

  return (
    <SubScreen title="Contact Us">
      <ScrollView style={tw`flex-1`} contentContainerStyle={tw`px-4 pt-4 pb-6`}>
        {/* Emergency hotline */}
        <View style={[tw`w-full p-3 rounded-[10px] bg-danger-soft border`, { borderColor: "rgba(229,72,77,0.6)" }]}>
          <View style={tw`flex-row items-center`}>
            <FlutterIcon name="warning-amber" size={18} color={colors.danger} />
            <AppText weight="bold" cls="ml-1.5 text-sm text-danger">
              24/7 Emergency Hotline
            </AppText>
          </View>
          <AppText weight="medium" cls="text-[11px] text-muted mt-1.5">
            {CONTACT.hotlineText}
          </AppText>
        </View>
        <View style={tw`h-3`} />

        {/* Call / WhatsApp / Email */}
        <View style={tw`bg-white rounded-xl border border-line`}>
          <ContactRow
            icon={<FlutterIcon name="phone" size={20} color={colors.ink} />}
            title="Customer Service"
            subtitle={CONTACT.phone}
            buttonText="Call"
            buttonColor="#1668D6"
            onTap={onCall}
          />
          <Divider />
          <ContactRow
            icon={<SvgIcon source={ImagesLink.wChat} size={20} tintColor="#3DBE6E" />}
            title="WhatsApp Support"
            subtitle={CONTACT.whatsapp}
            buttonText="Chat"
            buttonColor="#3DBE6E"
            onTap={onChat}
          />
          <Divider />
          <ContactRow
            icon={<FlutterIcon name="mail-outline" size={20} color={colors.ink} />}
            title="Email"
            subtitle={CONTACT.email}
            buttonText="Send"
            buttonColor="#21B8E0"
            onTap={onEmail}
          />
        </View>
        <View style={tw`h-4`} />

        <SectionTitle text="Operating Hours" />
        <View style={tw`h-1.5`} />
        <View style={tw`bg-white rounded-xl border border-line`}>
          {CONTACT.hours.map((h, i) => (
            <View key={h.day}>
              <View style={tw`px-3 py-3 flex-row items-center justify-between`}>
                <AppText weight="medium" cls="text-sm text-body">
                  {h.day}
                </AppText>
                <AppText weight="bold" cls={`text-xs ${i === CONTACT.hours.length - 1 ? "text-danger" : "text-ink"}`}>
                  {h.time}
                </AppText>
              </View>
              {i !== CONTACT.hours.length - 1 ? <Divider /> : null}
            </View>
          ))}
        </View>
        <View style={tw`h-4`} />

        <SectionTitle text="Office Location" />
        <View style={tw`h-1.5`} />
        <View style={tw`p-2 bg-white rounded-xl border border-line`}>
          {/* Map placeholder */}
          <View style={tw`h-[100px] w-full rounded-lg bg-line items-center justify-center overflow-hidden`}>
            <FlutterIcon name="location-on" size={32} color={colors.danger} />
          </View>
          <AppText weight="bold" cls="text-xs text-ink mt-2">
            {CONTACT.officeName}
          </AppText>
          <AppText weight="medium" cls="text-[10px] text-muted mt-0.5">
            {CONTACT.officeAddress}
          </AppText>
        </View>
      </ScrollView>
    </SubScreen>
  );
}
