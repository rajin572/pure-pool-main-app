import { Href, router } from "expo-router";

/** Get.toNamed */
export const push = (path: string) => router.push(path as Href);
/** Get.offAllNamed */
export const offAll = (path: Href | string) => {
  if (router.canDismiss()) router.dismissAll();
  router.replace(path as Href);
};

export const AUTH_ROUTES = {
  signUp: "/(auth)/sign-up",
  signIn: "/(auth)/sign-in",
  otp: "/(auth)/otp-verification",
  forgotPasswordEmail: "/(auth)/forgot-password-email",
  forgotPasswordOtp: "/(auth)/forgot-password-otp",
  setNewPassword: "/(auth)/set-new-password",
  poolLocation: "/(auth)/pool-location",
  navigationBar: "/(tabs)",
  terms: "/(main)/terms",
  privacy: "/(main)/privacy",
} as const;
