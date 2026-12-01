/** Stripe's React Native SDK is native only: card payment stays off in the web build (the website takes it). */
export const CARD_PAYMENTS_ENABLED = false;

export function usePayInvoice() {
  return {
    pay: async (_invoiceId: string, _onSubmitted?: () => void) => {},
    paying: false,
    submittedId: null as string | null,
  };
}
