import { useCallback, useEffect, useState } from "react";
import type { ComplianceHealth } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseComplianceHealthResult {
  /** The compliance snapshot, or `undefined` until it loads. */
  health?: ComplianceHealth;
  loading: boolean;
  error?: Error;
  refetch: () => Promise<void>;
}

/**
 * Fetches the cross-module compliance snapshot (`GET /v1/analytics/compliance-health`) —
 * reconciliation, GST filing, fraud posture, KYB and headline KPIs in one call. The
 * `windowDays` trailing window drives the KPIs (default 30). Must be used within a
 * `<QeetPayProvider>`.
 */
export function useComplianceHealth(windowDays = 30): UseComplianceHealthResult {
  const client = useClient();
  const [health, setHealth] = useState<ComplianceHealth>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setHealth(await client.complianceHealth(windowDays));
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [client, windowDays]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    client.complianceHealth(windowDays).then(
      (h) => {
        if (!cancelled) {
          setHealth(h);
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
  }, [client, windowDays]);

  return { health, loading, error, refetch };
}
