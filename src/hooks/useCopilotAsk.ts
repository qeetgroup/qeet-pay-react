import { useCallback, useState } from "react";
import type { CopilotAnswer, CopilotAskInput, CopilotSurface } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseCopilotAskResult {
  /**
   * Asks the copilot a question. Pass a string, or a `{ question, conversationId }`
   * to continue a thread. Resolves with the `CopilotAnswer` and stores it on `answer`.
   */
  ask: (input: string | CopilotAskInput) => Promise<CopilotAnswer>;
  /** The most recent answer, if any (carries the `conversationId` to continue with). */
  answer?: CopilotAnswer;
  loading: boolean;
  error?: Error;
  /** Clears `answer`/`error` back to the initial state. */
  reset: () => void;
}

/**
 * Mutation hook for the finance copilot. `surface` selects the endpoint — `treasury`
 * and `reconciliation` map to `/v1/copilot/{surface}/ask`, the default `query` to the
 * general `/v1/copilot/query`. The returned `answer.conversationId` can be threaded
 * back into a follow-up `ask`. Must be used within a `<QeetPayProvider>`.
 */
export function useCopilotAsk(surface: CopilotSurface = "query"): UseCopilotAskResult {
  const client = useClient();
  const [answer, setAnswer] = useState<CopilotAnswer>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error>();

  const ask = useCallback(
    async (input: string | CopilotAskInput) => {
      const body = typeof input === "string" ? { question: input } : input;
      setLoading(true);
      setError(undefined);
      try {
        const result = await client.copilotAsk(surface, body);
        setAnswer(result);
        return result;
      } catch (e) {
        setError(e as Error);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [client, surface],
  );

  const reset = useCallback(() => {
    setAnswer(undefined);
    setError(undefined);
    setLoading(false);
  }, []);

  return { ask, answer, loading, error, reset };
}
