import { useEffect } from "react";
import { OtpScreenBody } from "./components";
import { ensureResendTimer, resendOtp, setOtpDigit, signupOtpRefs, useSignup, verifyOtp } from "./signup.store";

/** Port of otp_verification_screen.dart (signup OTP, SignupController) */
export default function OtpVerificationScreen() {
  const s = useSignup();
  useEffect(() => ensureResendTimer(), []);
  return (
    <OtpScreenBody
      topPadding={20}
      email={s.email}
      values={s.otp}
      inputRefs={signupOtpRefs}
      onChangeDigit={setOtpDigit}
      canResend={s.canResendOtp}
      seconds={s.resendTimer}
      onResend={resendOtp}
      resending={s.isResending}
      isLoading={s.isLoading}
      onVerify={verifyOtp}
    />
  );
}
