import { useCallback, useEffect, useState } from "react";
import type { AnalyticsRange, MrrWaterfallRow } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseMrrResult {
  /** The MRR movement waterfall rows for the range, newest period last. */
  rows: MrrWaterfallRow[];
  loading: boolean;
  error?: Error;
  refetch: () => Promise<void>;
}

/**
 * Fetches the MRR movement waterfall (`new / expansion / contraction / churn /
 * reactivation / netChange`) over `{ from, to }`. Must be used within a
 * `<QeetPayProvider>`.
 */
export function useMrr(range: AnalyticsRange): UseMrrResult {
  const client = useClient();
  const [rows, setRows] = useState<MrrWaterfallRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const { from, to } = range;

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setRows(await client.mrr({ from, to }));
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [client, from, to]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    client.mrr({ from, to }).then(
      (r) => {
        if (!cancelled) {
          setRows(r);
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
  }, [client, from, to]);

  return { rows, loading, error, refetch };
}
