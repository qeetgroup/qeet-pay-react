import { useCallback, useEffect, useState } from "react";
import type { FraudDecisionSummary } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseFraudDecisionsResult {
  /** Recent fraud-scoring decisions, newest first (as returned by the server). */
  decisions: FraudDecisionSummary[];
  loading: boolean;
  error?: Error;
  refetch: () => Promise<void>;
}

/**
 * Fetches recent fraud-scoring decisions (`GET /v1/fraud/decisions`) — score +
 * allow/review/block outcome per payment. For the full reason breakdown of one
 * decision, call `client.getFraudDecision(id)`. Must be used within a
 * `<QeetPayProvider>`.
 */
export function useFraudDecisions(): UseFraudDecisionsResult {
  const client = useClient();
  const [decisions, setDecisions] = useState<FraudDecisionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setDecisions(await client.listFraudDecisions());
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
    client.listFraudDecisions().then(
      (d) => {
        if (!cancelled) {
          setDecisions(d);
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

  return { decisions, loading, error, refetch };
}
