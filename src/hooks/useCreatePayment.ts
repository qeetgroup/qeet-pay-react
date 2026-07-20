import { useCallback, useState } from "react";
import type { CreatePaymentInput, Payment } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseCreatePaymentResult {
  /** Creates (and authorizes) a payment; resolves with the created `Payment` and stores it on `payment`. */
  createPayment: (input: CreatePaymentInput) => Promise<Payment>;
  /** The most recently created payment, if any. */
  payment?: Payment;
  loading: boolean;
  error?: Error;
  /** Clears `payment`/`error` back to the initial state. */
  reset: () => void;
}

/**
 * Mutation hook for creating a payment. Tracks in-flight / result / error state so
 * a checkout button can drive itself. Must be used within a `<QeetPayProvider>`.
 */
export function useCreatePayment(): UseCreatePaymentResult {
  const client = useClient();
  const [payment, setPayment] = useState<Payment>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error>();

  const createPayment = useCallback(
    async (input: CreatePaymentInput) => {
      setLoading(true);
      setError(undefined);
      try {
        const created = await client.createPayment(input);
        setPayment(created);
        return created;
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
    setPayment(undefined);
    setError(undefined);
    setLoading(false);
  }, []);

  return { createPayment, payment, loading, error, reset };
}
