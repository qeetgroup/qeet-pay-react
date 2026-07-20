import { useCallback, useEffect, useState } from "react";
import type { AgentMandate } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseAgentMandatesResult {
  /** The spend mandates delegated to AI agents. */
  mandates: AgentMandate[];
  loading: boolean;
  error?: Error;
  refetch: () => Promise<void>;
}

/**
 * Fetches the merchant's agentic spend mandates (`GET /v1/agentic/mandates`) — each
 * with its per-txn / cumulative caps and remaining budget. Issue one with
 * `client.issueAgentMandate(...)`. Must be used within a `<QeetPayProvider>`.
 */
export function useAgentMandates(): UseAgentMandatesResult {
  const client = useClient();
  const [mandates, setMandates] = useState<AgentMandate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setMandates(await client.listAgentMandates());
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
    client.listAgentMandates().then(
      (m) => {
        if (!cancelled) {
          setMandates(m);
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

  return { mandates, loading, error, refetch };
}
