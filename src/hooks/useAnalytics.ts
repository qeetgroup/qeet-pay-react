import { useCallback, useEffect, useState } from "react";
import type { ArrView } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseAnalyticsResult {
  /** Current MRR + ARR snapshot, or `undefined` until it loads. */
  arr?: ArrView;
  loading: boolean;
  error?: Error;
  refetch: () => Promise<void>;
}

/**
 * Fetches the current MRR + ARR snapshot (`GET /v1/analytics/arr`) — the headline
 * numbers for a billing dashboard. For the MRR waterfall over a range use
 * `useMrr`; for TPV / success-rate / cash-flow, call the client directly. Must be
 * used within a `<QeetPayProvider>`.
 */
export function useAnalytics(): UseAnalyticsResult {
  const client = useClient();
  const [arr, setArr] = useState<ArrView>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setArr(await client.arr());
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    client.arr().then(
      (a) => {
        if (!cancelled) {
          setArr(a);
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
  }, [client]);

  return { arr, loading, error, refetch };
}
