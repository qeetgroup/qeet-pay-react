import { useCallback, useEffect, useState } from "react";
import type { Payment } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UsePaymentResult {
  /** The payment, or `undefined` until it loads. */
  payment?: Payment;
  loading: boolean;
  error?: Error;
  /** Re-fetches the payment from the server (e.g. to poll for a status change). */
  refetch: () => Promise<void>;
}

/**
 * Fetches a single payment by id and keeps it in local state. Pass a falsy `id` to
 * disable. Must be used within a `<QeetPayProvider>`.
 */
export function usePayment(id: string | undefined | null): UsePaymentResult {
  const client = useClient();
  const [payment, setPayment] = useState<Payment>();
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState<Error>();

  const refetch = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(undefined);
    try {
      setPayment(await client.getPayment(id));
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [client, id]);

  useEffect(() => {
    if (!id) {
      setPayment(undefined);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    client.getPayment(id).then(
      (p) => {
        if (!cancelled) {
          setPayment(p);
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
  }, [client, id]);

  return { payment, loading, error, refetch };
}
