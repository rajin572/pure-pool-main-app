import { ComponentProps, useState } from "react";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRequestAccountDeletionMutation } from "@/api/authApi";
import { AppText } from "@/components/ui/AppText";
import ScreenHeader from "@/components/ui/ScreenHeader";
import tw, { colors } from "@/lib/tailwind";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg, successMsg } from "@/lib/toast";
import DeleteAccountDialog, { CONFIRM_WORD } from "../components/DeleteAccountDialog";
import { go } from "../nav";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface TileProps {
  icon: ComponentProps<typeof FlutterIcon>["name"];
  label: string;
  onTap: () => void;
  isDanger?: boolean;
}

// Flutter draws this border via Material(shape: side), which takes no layout space: 14px padding - 1px border.
function Tile({ icon, label, onTap, isDanger = false }: TileProps) {
  const mainColor = isDanger ? colors.danger : colors.ink;
  return (
    <Pressable
      onPress={onTap}
      style={({ pressed }) => [
        tw`px-3 py-[13px] rounded-xl border flex-row items-center`,
        isDanger ? tw`bg-danger-soft border-danger` : tw`bg-white border-line`,
        pressed && { opacity: 0.85 },
      ]}
    >
      <FlutterIcon name={icon} size={18} color={mainColor} />
      <AppText weight="semibold" cls="flex-1 ml-[10px] text-[15px]" style={{ color: mainColor }}>
        {label}
      </AppText>
      <FlutterIcon name="chevron-right" size={20} color={mainColor} />
    </Pressable>
  );
}

/** Port of screen/password_security_screen.dart + controller/password_security_controller.dart */
export default function PasswordSecurityScreen() {
  const [dialogVisible, setDialogVisible] = useState(false);
  const [text, setText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [requestDeletion] = useRequestAccountDeletionMutation();
  const canDelete = text.trim().toUpperCase() === CONFIRM_WORD;

  const onDeleteAccount = () => {
    setText("");
    setIsDeleting(false);
    setDialogVisible(true);
  };

  const confirmDelete = async () => {
    if (!canDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      // The backend only records the request for the office: the account and the session stay active (Q-49).
      await requestDeletion().unwrap();
      setDialogVisible(false);
      successMsg("Request submitted", "The office will contact you.");
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`flex-1 px-4 pt-3 pb-4`}>
        <ScreenHeader title="Password & Security" />
        <View style={tw`h-[26px]`} />
        <Tile icon="lock-outline" label="Change Password" onTap={() => go("/(main)/change-password")} />
        <View style={tw`h-[14px]`} />
        <Tile icon="delete-outline" label="Delete Account" onTap={onDeleteAccount} isDanger />
      </View>

      <DeleteAccountDialog
        visible={dialogVisible}
        text={text}
        onChangeText={setText}
        isDeleting={isDeleting}
        canDelete={canDelete}
        onCancel={() => setDialogVisible(false)}
        onConfirm={confirmDelete}
      />
    </SafeAreaView>
  );
}
