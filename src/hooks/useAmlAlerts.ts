import { useCallback, useEffect, useState } from "react";
import type { AmlAlert, AmlAlertStatus } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseAmlAlertsResult {
  /** The AML alerts matching the current `status` filter (or all). */
  alerts: AmlAlert[];
  loading: boolean;
  error?: Error;
  refetch: () => Promise<void>;
}

/**
 * Fetches AML transaction-monitoring / screening alerts (`GET /v1/aml/alerts`),
 * optionally filtered by `status` (`OPEN` / `DISMISSED` / `ESCALATED`). Must be used
 * within a `<QeetPayProvider>`.
 */
export function useAmlAlerts(status?: AmlAlertStatus): UseAmlAlertsResult {
  const client = useClient();
  const [alerts, setAlerts] = useState<AmlAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setAlerts(await client.listAmlAlerts(status));
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [client, status]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    client.listAmlAlerts(status).then(
      (a) => {
        if (!cancelled) {
          setAlerts(a);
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
  }, [client, status]);

  return { alerts, loading, error, refetch };
}
