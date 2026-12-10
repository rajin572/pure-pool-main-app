import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useLoginMutation } from "@/api/authApi";
import { parseSession } from "@/api/session";
import { AppText } from "@/components/ui/AppText";
import { ImagesLink } from "@/config/images";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg, successMsg } from "@/lib/toast";
import tw from "@/lib/tailwind";
import { AuthBackButton, AuthButton, AuthLabel, AuthScaffold, AuthTextField, Gap } from "./components";
import { AUTH_ROUTES, offAll, push } from "./routes";
import { routeForUser, startSession } from "./session";
import { emailError as getEmailError } from "./validators";

/** Port of signInScreen.dart + SignInController */
export default function SignInScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const [login] = useLoginMutation();
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");


  const validateSignInForm = () => {
    const e = getEmailError(email);
    setEmailError(e);
    const p = password.length === 0 ? "Password is required" : "";
    setPasswordError(p);
    return !e && !p;
  };

  const signIn = async () => {
    if (!validateSignInForm()) return;

    try {
      setLoading(true);
      const res = await login({ email: email.trim(), password }).unwrap();
      const session = parseSession(res);
      if (!session || !(await startSession(session))) return;
      successMsg("Success", "Signed in successfully!");
      offAll(await routeForUser(session.user));
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScaffold>
      <Gap h={14} />
      <AuthBackButton />

      {/* Logo */}
      <View style={tw`items-center`}>
        <Image source={ImagesLink.splashLogo} contentFit="contain" style={{ height: 144, width: (144 * 736) / 576 }} />
      </View>

      <Gap h={12} />

      <AppText weight="bold" cls="text-[32px] text-ink text-center">
        Welcome back
      </AppText>
      <Gap h={4} />
      <AppText weight="semibold" cls="text-[16px] text-muted text-center">
        Sign in to continue to Pure Pool
      </AppText>

      <Gap h={14} />

      <AuthLabel text="Email" />
      <Gap h={6} />
      <AuthTextField
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          if (emailError) setEmailError("");
        }}
        hint="Enter Your Email"
        icon="mail-outline"
        keyboardType="email-address"
        error={emailError}
      />

      <Gap h={14} />

      <AuthLabel text="Password" />
      <Gap h={6} />
      <AuthTextField
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (passwordError) setPasswordError("");
        }}
        hint="Enter Your Password"
        icon="lock-outline"
        obscureText={!isPasswordVisible}
        error={passwordError}
        toggle={{ visible: isPasswordVisible, onPress: () => setPasswordVisible((v) => !v) }}
      />

      <Gap h={12} />

      {/* Forgot password (owner 2026-12-10: no "Remember me"; the session is always kept until logout) */}
      <View style={tw`flex-row justify-end items-center`}>
        <Pressable onPress={() => push(AUTH_ROUTES.forgotPasswordEmail)}>
          <AppText weight="semibold" cls="text-[14px] text-primary">
            Forgot password?
          </AppText>
        </Pressable>
      </View>

      <Gap h={20} />

      <AuthButton text="Sign In" onPress={signIn} loading={isLoading} />

      <Gap h={24} />

      <Pressable onPress={() => push(AUTH_ROUTES.signUp)} style={tw`items-center`}>
        <AppText weight="semibold" cls="text-[16px] text-muted">
          {"Didn't have an account? "}
          <AppText weight="bold" cls="text-primary">
            Sign up
          </AppText>
        </AppText>
      </Pressable>

      <Gap h={32} />
    </AuthScaffold>
  );
}
