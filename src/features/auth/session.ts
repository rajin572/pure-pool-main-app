import type { Href } from "expo-router";
import { authApi } from "@/api/authApi";
import { baseApi } from "@/api/baseApi";
import { onboardingApi } from "@/api/onboardingApi";
import type { AuthSession, AuthUser } from "@/api/types";
import { isAllowedRole } from "@/config/roles";
import { getErrorStatus } from "@/lib/errors";
import { errorMsg } from "@/lib/toast";
import { resumeRegistration } from "@/features/pool-registration/store";
import { store } from "@/store/store";
import { clearAuthStorage, getAuthToken, setRememberSession, setSessionTokens } from "@/utils/authStorage";
import { set as setSignup } from "./signup.store";
import { AUTH_ROUTES } from "./routes";

const WRONG_ROLE = "This app is for Pure Pool customers. Please use the account you registered here with.";

/** Store a new session (login / register). Returns false and clears it when the role does not belong in this app. */
export async function startSession(session: AuthSession, remember = true): Promise<boolean> {
  if (!isAllowedRole(session.user.role)) {
    await clearAuthStorage();
    errorMsg(WRONG_ROLE);
    return false;
  }
  await setRememberSession(remember);
  await setSessionTokens(session.accessToken, session.refreshToken);
  store.dispatch(baseApi.util.resetApiState());
  return true;
}

/**
 * Where a signed-in customer belongs, from `GET /onboarding` → nextStep:
 *   VERIFY_EMAIL → code screen · POOL_DETAILS / SUBMIT_FOR_REVIEW → pool registration wizard · otherwise → tabs
 * (a pending customer reaches the tabs; sections that need approval show the "being reviewed" state).
 */
export async function routeForUser(user: AuthUser): Promise<Href> {
  if (!user.emailVerified) {
    setSignup({ email: user.email });
    return AUTH_ROUTES.otp as Href;
  }
  const res = await store.dispatch(onboardingApi.endpoints.getOnboarding.initiate(undefined, { forceRefetch: true }));
  const status = res.data?.data;
  const step = status?.nextStep;
  if (step === "VERIFY_EMAIL") {
    setSignup({ email: user.email });
    return AUTH_ROUTES.otp as Href;
  }
  // resume the wizard where the saved pool data ends (fresh start when nothing was saved)
  if (status && (step === "POOL_DETAILS" || step === "SUBMIT_FOR_REVIEW")) return resumeRegistration(status) as Href;
  return AUTH_ROUTES.navigationBar as Href;
}

/**
 * Splash: restore the stored session. No token → Welcome. A 401 that the refresh cannot fix is handled by
 * baseApi (it signs out). Offline / server down → keep the session and open the tabs, whose screens show
 * their own error state with "Try again".
 */
export async function resolveStartRoute(): Promise<Href> {
  if (!(await getAuthToken())) return "/(auth)/welcome";
  const me = await store.dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }));
  if (me.error) {
    const status = getErrorStatus(me.error);
    if (status === 401 || status === 403) {
      await clearAuthStorage();
      return "/(auth)/welcome";
    }
    return AUTH_ROUTES.navigationBar as Href;
  }
  const user = me.data!.data;
  if (!isAllowedRole(user.role)) {
    await clearAuthStorage();
    errorMsg(WRONG_ROLE);
    return "/(auth)/welcome";
  }
  return routeForUser(user);
}
