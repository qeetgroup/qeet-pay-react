import { useCallback, useState } from "react";
import type { SweepRun } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseRunSweepsResult {
  /** Runs the sweep engine once; resolves with the `SweepRun` and stores it on `result`. */
  runSweeps: () => Promise<SweepRun>;
  /** The most recent sweep run, if any. */
  result?: SweepRun;
  loading: boolean;
  error?: Error;
  /** Clears `result`/`error` back to the initial state. */
  reset: () => void;
}

/**
 * Mutation hook that triggers the treasury sweep engine (`POST /v1/treasury/sweeps/run`),
 * executing every rule that fires and returning how much was swept. Pair with
 * `useTreasuryRules` for the rule list. Must be used within a `<QeetPayProvider>`.
 */
export function useRunSweeps(): UseRunSweepsResult {
  const client = useClient();
  const [result, setResult] = useState<SweepRun>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error>();

  const runSweeps = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const run = await client.runSweeps();
      setResult(run);
      return run;
    } catch (e) {
      setError(e as Error);
      throw e;
    } finally {
      setLoading(false);
    }
  }, [client]);

  const reset = useCallback(() => {
    setResult(undefined);
    setError(undefined);
    setLoading(false);
  }, []);

  return { runSweeps, result, loading, error, reset };
}
