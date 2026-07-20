import { useCallback, useState } from "react";
import type { PaymentLink, PayLinkInput } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UsePayPaymentLinkResult {
  /** Pays the link with the given `code`, capturing a real payment; resolves with the updated `PaymentLink`. */
  pay: (code: string, input: PayLinkInput) => Promise<PaymentLink>;
  /** The link after the most recent pay attempt, if any. */
  link?: PaymentLink;
  loading: boolean;
  error?: Error;
  /** Clears `link`/`error` back to the initial state. */
  reset: () => void;
}

/**
 * Mutation hook for paying a payment link by its share `code`. Powers
 * `<PaymentLinkCheckout>`, but is usable directly. Must be used within a
 * `<QeetPayProvider>`.
 */
export function usePayPaymentLink(): UsePayPaymentLinkResult {
  const client = useClient();
  const [link, setLink] = useState<PaymentLink>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error>();

  const pay = useCallback(
    async (code: string, input: PayLinkInput) => {
      setLoading(true);
      setError(undefined);
      try {
        const paid = await client.payPaymentLink(code, input);
        setLink(paid);
        return paid;
      } catch (e) {
        setError(e as Error);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  const reset = useCallback(() => {
    setLink(undefined);
    setError(undefined);
    setLoading(false);
  }, []);

  return { pay, link, loading, error, reset };
}
