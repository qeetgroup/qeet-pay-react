import { useCallback, useEffect, useState } from "react";
import type { PayrollBatchSummary } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UsePayrollBatchesResult {
  /** The merchant's payroll batches, list-row shape. */
  batches: PayrollBatchSummary[];
  loading: boolean;
  error?: Error;
  refetch: () => Promise<void>;
}

/**
 * Fetches the merchant's payroll batches (`GET /v1/payroll/batches`) — totals + paid /
 * failed counts per batch, suited to a payroll dashboard. Must be used within a
 * `<QeetPayProvider>`.
 */
export function usePayrollBatches(): UsePayrollBatchesResult {
  const client = useClient();
  const [batches, setBatches] = useState<PayrollBatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setBatches(await client.listPayrollBatches());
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
    client.listPayrollBatches().then(
      (b) => {
        if (!cancelled) {
          setBatches(b);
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

  return { batches, loading, error, refetch };
}
