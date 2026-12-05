import { TextInput } from "react-native";
import { authApi } from "@/api/authApi";
import { parseSession } from "@/api/session";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg, successMsg } from "@/lib/toast";
import { store as reduxStore } from "@/store/store";
import { AUTH_ROUTES, offAll, push } from "./routes";
import { routeForUser, startSession } from "./session";
import { createStore } from "./store";
import { confirmPasswordError, emailError, isPhoneNumber, newPasswordError } from "./validators";

/** Port of SignupController (permanent GetX controller shared by sign-up + OTP screens). */
const OTP_EMPTY = ["", "", "", "", "", ""];

const store = createStore({
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  otp: OTP_EMPTY,
  resendTimer: 45,
  canResendOtp: false,
  isResending: false,
  isPasswordVisible: false,
  isConfirmPasswordVisible: false,
  agreeToTerms: true,
  isLoading: false,
  fullNameError: "",
  emailError: "",
  phoneError: "",
  passwordError: "",
  confirmPasswordError: "",
});

export const useSignup = store.use;
export const set = store.set;

/** OTP focus nodes */
export const signupOtpRefs: (TextInput | null)[] = [];

let timer: ReturnType<typeof setInterval> | undefined;

export const togglePasswordVisibility = () => set({ isPasswordVisible: !store.get().isPasswordVisible });
export const toggleConfirmPasswordVisibility = () => set({ isConfirmPasswordVisible: !store.get().isConfirmPasswordVisible });
export const toggleAgreeToTerms = () => set({ agreeToTerms: !store.get().agreeToTerms });

function validateFullName() {
  const v = store.get().fullName.trim();
  let err = "";
  if (!v) err = "Full name is required";
  else if (v.length < 3) err = "Must be at least 3 characters";
  set({ fullNameError: err });
  return !err;
}

function validateEmail() {
  const err = emailError(store.get().email);
  set({ emailError: err });
  return !err;
}

function validatePhone() {
  const v = store.get().phone.trim();
  let err = "";
  if (!v) err = "Phone number is required";
  else if (!isPhoneNumber(v)) err = "Please enter a valid phone number";
  set({ phoneError: err });
  return !err;
}

function validatePassword() {
  const err = newPasswordError(store.get().password);
  set({ passwordError: err });
  return !err;
}

function validateConfirmPassword() {
  const { confirmPassword, password } = store.get();
  const err = confirmPasswordError(confirmPassword, password);
  set({ confirmPasswordError: err });
  return !err;
}

function validateSignUpForm() {
  const a = validateFullName();
  const b = validateEmail();
  const c = validatePhone();
  const d = validatePassword();
  const e = validateConfirmPassword();
  return a && b && c && d && e;
}

export async function continueSignUp() {
  if (!validateSignUpForm()) return;

  if (!store.get().agreeToTerms) {
    errorMsg("Error", "Please accept the Terms of Service and Privacy Policy");
    return;
  }

  try {
    set({ isLoading: true });
    // Strict backend body: confirmPassword and agreeToTerms stay in the app. The response already carries the tokens.
    const { fullName, email, phone, password } = store.get();
    const res = await reduxStore
      .dispatch(
        authApi.endpoints.register.initiate({
          name: fullName.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        }),
      )
      .unwrap();
    const session = parseSession(res);
    if (!session || !(await startSession(session, true))) return;
    set({ password: "", confirmPassword: "" });
    push(AUTH_ROUTES.otp);
    startResendTimer();
  } catch (e) {
    errorMsg("Error", getErrorMessage(e));
  } finally {
    set({ isLoading: false });
  }
}

export const navigateToSignIn = () => push(AUTH_ROUTES.signIn);

export const getOtp = () => store.get().otp.join("");

export async function verifyOtp() {
  if (getOtp().length !== 6) {
    errorMsg("Error", "Please enter complete 6-digit OTP");
    return;
  }

  try {
    set({ isLoading: true });
    await reduxStore
      .dispatch(authApi.endpoints.verifyEmail.initiate({ email: store.get().email.trim(), code: getOtp() }))
      .unwrap();
    successMsg("Success", "Email verified successfully!");
    // GET /onboarding decides the next screen (normally the pool registration wizard)
    const me = await reduxStore.dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }));
    const route = me.data ? await routeForUser(me.data.data) : AUTH_ROUTES.poolLocation;
    set({ otp: OTP_EMPTY });
    offAll(route);
  } catch (e) {
    errorMsg("Error", getErrorMessage(e));
  } finally {
    set({ isLoading: false });
  }
}

export async function resendOtp() {
  // One request at a time: the mail can take a few seconds and a second tap would send a second code.
  if (!store.get().canResendOtp || store.get().isResending) return;

  try {
    set({ isResending: true });
    await reduxStore
      .dispatch(authApi.endpoints.resendVerification.initiate({ email: store.get().email.trim() }))
      .unwrap();
    successMsg("Success", "OTP resent successfully");
    clearOtpFields();
    startResendTimer();
  } catch (e) {
    errorMsg("Error", getErrorMessage(e));
  } finally {
    set({ isResending: false });
  }
}

export function startResendTimer() {
  set({ canResendOtp: false, resendTimer: 45 });
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    const { resendTimer } = store.get();
    if (resendTimer > 0) {
      set({ resendTimer: resendTimer - 1 });
    } else {
      set({ canResendOtp: true });
      if (timer) clearInterval(timer);
      timer = undefined;
    }
  }, 1000);
}

/** The code screen can also be opened from sign-in (unverified account): start the countdown if none is running. */
export const ensureResendTimer = () => {
  if (!timer && !store.get().canResendOtp) startResendTimer();
};

export function setOtpDigit(index: number, value: string) {
  set({ otp: store.get().otp.map((v, i) => (i === index ? value : v)) });
}

function clearOtpFields() {
  set({ otp: OTP_EMPTY });
  signupOtpRefs[0]?.focus();
}
