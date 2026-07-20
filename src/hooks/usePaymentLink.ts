import { useCallback, useEffect, useState } from "react";
import type { PaymentLink } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UsePaymentLinkResult {
  /** The resolved payment link, or `undefined` until it loads. */
  link?: PaymentLink;
  loading: boolean;
  error?: Error;
  /** Re-fetches the link from the server. */
  refetch: () => Promise<void>;
}

/**
 * Fetches a payment link by its share `code` and keeps it in local state. Pass a
 * falsy `code` to disable. Must be used within a `<QeetPayProvider>`.
 *
 * The backend has no public get-by-code route yet, so this resolves via the
 * merchant's link list — see `QeetPayClient.getPaymentLinkByCode`.
 */
export function usePaymentLink(code: string | undefined | null): UsePaymentLinkResult {
  const client = useClient();
  const [link, setLink] = useState<PaymentLink>();
  const [loading, setLoading] = useState(Boolean(code));
  const [error, setError] = useState<Error>();

  const refetch = useCallback(async () => {
    if (!code) return;
    setLoading(true);
    setError(undefined);
    try {
      setLink(await client.getPaymentLinkByCode(code));
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [client, code]);

  useEffect(() => {
    if (!code) {
      setLink(undefined);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    client.getPaymentLinkByCode(code).then(
      (l) => {
        if (!cancelled) {
          setLink(l);
          setLoading(false);
        }
      },
      (e) => {
        if (!cancelled) {
          setError(e as Error);
          setLoading(false);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [client, code]);

  return { link, loading, error, refetch };
}
