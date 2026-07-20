import { useCallback, useEffect, useState } from "react";
import type { TreasuryRule } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseTreasuryRulesResult {
  /** The merchant's auto-sweep rules. */
  rules: TreasuryRule[];
  loading: boolean;
  error?: Error;
  refetch: () => Promise<void>;
}

/**
 * Fetches the merchant's treasury auto-sweep rules (`GET /v1/treasury/rules`). Pair
 * with `useRunSweeps` to trigger the engine. Must be used within a
 * `<QeetPayProvider>`.
 */
export function useTreasuryRules(): UseTreasuryRulesResult {
  const client = useClient();
  const [rules, setRules] = useState<TreasuryRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setRules(await client.listTreasuryRules());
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
    client.listTreasuryRules().then(
      (r) => {
        if (!cancelled) {
          setRules(r);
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

  return { rules, loading, error, refetch };
}
