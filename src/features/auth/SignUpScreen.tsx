import { Text, View, Pressable } from "react-native";
import { AppText } from "@/components/ui/AppText";
import tw from "@/lib/tailwind";
import { AuthButton, AuthCheckbox, AuthLabel, AuthScaffold, AuthTextField, Gap } from "./components";
import { AUTH_ROUTES, push } from "./routes";
import {
  continueSignUp,
  navigateToSignIn,
  set,
  toggleAgreeToTerms,
  toggleConfirmPasswordVisibility,
  togglePasswordVisibility,
  useSignup,
} from "./signup.store";

/** Port of signup_screen.dart (CreateAccountScreen) + the form half of SignupController */
export default function SignUpScreen() {
  const s = useSignup();

  return (
    <AuthScaffold>
      <Gap h={20} />

      <AppText weight="bold" cls="text-[32px] text-ink-dark">
        Create account
      </AppText>
      <AppText weight="semibold" cls="text-[15px] text-muted">
        {"Let's start with your details"}
      </AppText>

      <Gap h={16} />

      <AuthLabel text="Full Name" />
      <Gap h={6} />
      <AuthTextField
        value={s.fullName}
        onChangeText={(v) => set({ fullName: v, ...(s.fullNameError ? { fullNameError: "" } : null) })}
        hint="Enter Your Full Name"
        icon="person-outline"
        error={s.fullNameError}
      />

      <Gap h={10} />

      <AuthLabel text="Email" />
      <Gap h={6} />
      <AuthTextField
        value={s.email}
        onChangeText={(v) => set({ email: v, ...(s.emailError ? { emailError: "" } : null) })}
        hint="Enter Your Email"
        icon="mail-outline"
        keyboardType="email-address"
        error={s.emailError}
      />

      <Gap h={10} />

      <AuthLabel text="Phone Number" />
      <Gap h={6} />
      <AuthTextField
        value={s.phone}
        onChangeText={(v) => set({ phone: v, ...(s.phoneError ? { phoneError: "" } : null) })}
        hint="Enter Your Phone Number"
        icon="phone_outlined"
        keyboardType="phone-pad"
        error={s.phoneError}
      />

      <Gap h={10} />

      <AuthLabel text="Password" />
      <Gap h={6} />
      <AuthTextField
        value={s.password}
        onChangeText={(v) => set({ password: v, ...(s.passwordError ? { passwordError: "" } : null) })}
        hint="Enter Your Password"
        icon="lock-outline"
        obscureText={!s.isPasswordVisible}
        error={s.passwordError}
        toggle={{ visible: s.isPasswordVisible, onPress: togglePasswordVisibility }}
      />

      <Gap h={10} />

      <AuthLabel text="Confirm Password" />
      <Gap h={6} />
      <AuthTextField
        value={s.confirmPassword}
        onChangeText={(v) => set({ confirmPassword: v, ...(s.confirmPasswordError ? { confirmPasswordError: "" } : null) })}
        hint="Enter Your Password"
        icon="lock-outline"
        obscureText={!s.isConfirmPasswordVisible}
        error={s.confirmPasswordError}
        toggle={{ visible: s.isConfirmPasswordVisible, onPress: toggleConfirmPasswordVisibility }}
      />

      <Gap h={10} />

      {/* Terms checkbox */}
      <View style={tw`flex-row items-center`}>
        <AuthCheckbox
          checked={s.agreeToTerms}
          onPress={toggleAgreeToTerms}
          radius={4}
          uncheckedBorderColor="#4C444C"
          checkedBorder={false}
        />
        <View style={tw`flex-1 ml-[5px]`}>
          <AppText cls="text-[13px] text-[#4B4B4B] leading-[18.2px]">
            {"I accept the "}
            <Text onPress={() => push(AUTH_ROUTES.terms)} style={[tw`text-[13px] text-primary`, { fontWeight: "600" }]}>
              Terms of Service
            </Text>
            {" and "}
            <Text onPress={() => push(AUTH_ROUTES.privacy)} style={[tw`text-[13px] text-primary`, { fontWeight: "600" }]}>
              Privacy Policy
            </Text>
          </AppText>
        </View>
      </View>

      <Gap h={28} />

      <AuthButton text="Continue" onPress={continueSignUp} loading={s.isLoading} />

      <Gap h={20} />

      <Pressable onPress={navigateToSignIn} style={tw`items-center`}>
        <AppText weight="semibold" cls="text-[14px] text-[#62636C]">
          {"Already have an account? "}
          <AppText weight="bold" cls="text-primary">
            Sign In
          </AppText>
        </AppText>
      </Pressable>

      <Gap h={42} />
    </AuthScaffold>
  );
}
