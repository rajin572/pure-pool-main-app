import { initPaymentSheet, initStripe, PaymentSheetError, presentPaymentSheet } from "@stripe/stripe-react-native";
import * as Linking from "expo-linking";
import { useState } from "react";
import { useCreatePaymentIntentMutation } from "@/api/invoiceApi";
import { STRIPE_PUBLISHABLE_KEY } from "@/config/env";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg, successMsg } from "@/lib/toast";

/** No publishable key = card payment is off and every Pay button stays hidden. */
export const CARD_PAYMENTS_ENABLED = !!STRIPE_PUBLISHABLE_KEY;

/**
 * Card payment of one invoice: payment intent from the backend, then Stripe's payment sheet.
 * A closed sheet only means Stripe accepted the card; the invoice turns PAID when the backend gets the Stripe
 * webhook, which also sends a notification (RealtimeBridge refreshes the invoices on it).
 */
export function usePayInvoice() {
  const [createIntent] = useCreatePaymentIntentMutation();
  const [paying, setPaying] = useState(false);
  /** invoice id whose payment Stripe accepted in this screen: Pay stays hidden while we wait for the webhook */
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const pay = async (invoiceId: string, onSubmitted?: () => void) => {
    if (paying) return;
    setPaying(true);
    try {
      const { data } = await createIntent(invoiceId).unwrap();
      await initStripe({ publishableKey: STRIPE_PUBLISHABLE_KEY, urlScheme: Linking.createURL("") });
      const init = await initPaymentSheet({
        merchantDisplayName: "PurePool",
        paymentIntentClientSecret: data.clientSecret,
        // where a bank page (3-D Secure and other redirect methods) sends the customer back to
        returnURL: Linking.createURL("stripe-redirect"),
      });
      if (init.error) return errorMsg("Payment could not start", init.error.message);
      const { error } = await presentPaymentSheet();
      if (error) {
        if (error.code !== PaymentSheetError.Canceled) errorMsg("Payment failed", error.message);
        return;
      }
      setSubmittedId(invoiceId);
      successMsg("Payment sent", "Waiting for confirmation");
      onSubmitted?.();
    } catch (e) {
      errorMsg("Payment could not start", getErrorMessage(e));
    } finally {
      setPaying(false);
    }
  };

  return { pay, paying, submittedId };
}
