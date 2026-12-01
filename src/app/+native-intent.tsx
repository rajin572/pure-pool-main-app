/**
 * Stripe sends the customer back from a bank page to `<scheme>://stripe-redirect`. The payment sheet handles it,
 * so it must not navigate: stay where we are (a cold start goes to the normal entry screen).
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (path.includes("stripe-redirect")) return initial ? "/" : null;
  return path;
}
