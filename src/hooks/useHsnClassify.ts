import { useCallback, useState } from "react";
import type { HsnClassification, HsnClassifyInput } from "@/types.js";
import { useClient } from "./useClient.js";

export interface UseHsnClassifyResult {
  /**
   * Classifies a line-item description into HSN/SAC suggestions. Pass a string, or a
   * `{ description }`. Resolves with the `HsnClassification` and stores it on `result`.
   */
  classify: (input: string | HsnClassifyInput) => Promise<HsnClassification>;
  /** The most recent classification, if any. */
  result?: HsnClassification;
  loading: boolean;
  error?: Error;
  /** Clears `result`/`error` back to the initial state. */
  reset: () => void;
}

/**
 * Mutation hook for AI HSN/SAC classification (`POST /v1/gst/classify`) — turns a
 * free-text item description into ranked HSN/SAC code suggestions with GST rates, so
 * an invoice form can pre-fill `hsnSac` + `gstRate`. Must be used within a
 * `<QeetPayProvider>`.
 */
export function useHsnClassify(): UseHsnClassifyResult {
  const client = useClient();
  const [result, setResult] = useState<HsnClassification>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error>();

  const classify = useCallback(
    async (input: string | HsnClassifyInput) => {
      const body = typeof input === "string" ? { description: input } : input;
      setLoading(true);
      setError(undefined);
      try {
        const classification = await client.classifyHsn(body);
        setResult(classification);
        return classification;
      } catch (e) {
        setError(e as Error);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  const reset = useCallback(() => {
    setResult(undefined);
    setError(undefined);
    setLoading(false);
  }, []);

  return { classify, result, loading, error, reset };
}
