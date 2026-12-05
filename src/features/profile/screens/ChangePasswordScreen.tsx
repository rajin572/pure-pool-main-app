import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useChangePasswordMutation, useGetMeQuery } from "@/api/authApi";
import { endSession } from "@/api/baseApi";
import GradientButton from "@/components/ui/GradientButton";
import LabeledField from "@/components/ui/LabeledField";
import ScreenHeader from "@/components/ui/ScreenHeader";
import tw, { colors } from "@/lib/tailwind";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg, successMsg } from "@/lib/toast";
import { useAppDispatch } from "@/store/hooks";
import FlutterIcon from "@/components/ui/FlutterIcon";

function PasswordField({ label, value, onChangeText }: { label: string; value: string; onChangeText: (v: string) => void }) {
  const [hidden, setHidden] = useState(true);
  return (
    <LabeledField
      label={label}
      value={value}
      onChangeText={onChangeText}
      icon="lock-outline"
      iconColor={colors.placeholder}
      hint="Enter Your Password"
      obscureText={hidden}
      isPassword
      suffix={
        <Pressable onPress={() => setHidden((h) => !h)} style={tw`pl-2`}>
          <FlutterIcon name={hidden ? "visibility_off_outlined" : "visibility_outlined"} size={20} color={colors.placeholder} />
        </Pressable>
      }
    />
  );
}

/** Port of screen/change_password_screen.dart + controller/change_password_controller.dart */
export default function ChangePasswordScreen() {
  const [current, setCurrent] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isSaving, setSaving] = useState(false);
  const [changePassword] = useChangePasswordMutation();
  const { refetch: refreshSession } = useGetMeQuery();
  const dispatch = useAppDispatch();

  const onUpdatePassword = async () => {
    if (isSaving) return;
    const c = current.trim();
    const n = newPass.trim();
    const cf = confirm.trim();

    if (!c || !n || !cf) {
      errorMsg("Error", "Please fill in all fields");
      return;
    }
    if (n.length < 12 || n.length > 72) {
      errorMsg("Error", "New password must be 12 to 72 characters");
      return;
    }
    if (n !== cf) {
      errorMsg("Error", "New password and confirm password do not match");
      return;
    }
    setSaving(true);
    try {
      // renews an expired access token first (a 401 on the change call itself would only mean "wrong password")
      await refreshSession();
      await changePassword({ currentPassword: c, newPassword: n }).unwrap();
      // the backend revokes every session (no new tokens), so sign in again with the new password
      await endSession(dispatch);
      successMsg("Success", "Password changed. Please sign in with your new password.");
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <KeyboardAvoidingView style={tw`flex-1`} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={tw`px-4 pt-3`}>
          <ScreenHeader title="Change Password" />
        </View>
        <ScrollView style={tw`flex-1`} contentContainerStyle={tw`p-4`} keyboardShouldPersistTaps="handled">
          <PasswordField label="Current Password" value={current} onChangeText={setCurrent} />
          <View style={tw`h-3`} />
          <PasswordField label="New Password" value={newPass} onChangeText={setNewPass} />
          <View style={tw`h-3`} />
          <PasswordField label="Confirm New Password" value={confirm} onChangeText={setConfirm} />
        </ScrollView>
        <View style={tw`px-4 pt-2 pb-4`}>
          <GradientButton text={isSaving ? "Updating..." : "Update Password"} height={48} onPress={onUpdatePassword} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
