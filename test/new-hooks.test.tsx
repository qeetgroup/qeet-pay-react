import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import {
  QeetPayClient,
  QeetPayProvider,
  useAgentMandates,
  useAmlAlerts,
  useComplianceHealth,
  useCopilotAsk,
  useFraudDecisions,
  useHsnClassify,
  usePayrollBatches,
  useRunSweeps,
  useTreasuryRules,
} from "@/index.js";

/** A fetch that routes by URL + method, returning canned JSON for the new surfaces. */
function router(): typeof fetch {
  return (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    const method = (init?.method ?? "GET").toUpperCase();
    const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status });

    if (u.includes("/v1/analytics/compliance-health")) {
      return json({
        merchantId: "m_1",
        generatedAt: "2026-07-20T00:00:00Z",
        overallStatus: "ATTENTION",
        reconciliation: { totalSettlements: 3, reconciledCount: 2, discrepancyCount: 1, pendingCount: 0, nodalBalanceMinor: 100000, nodalHealthy: true, status: "ATTENTION", asOf: "2026-07-20T00:00:00Z" },
        filing: { totalReturns: 2, filedCount: 2, preparedCount: 0, draftCount: 0, errorCount: 0, totalTaxFiledMinor: 5000, latestFiledPeriod: "2026-06", status: "HEALTHY", asOf: "2026-07-20T00:00:00Z" },
        fraud: { scoringEnabled: true, mode: "SANDBOX", description: "ok", asOf: "2026-07-20T00:00:00Z" },
        kyb: { overallStatus: "VERIFIED", panStatus: "VERIFIED", gstinStatus: "VERIFIED", bankStatus: "VERIFIED", onboardingComplete: true, verifiedAt: "2026-01-01T00:00:00Z", asOf: "2026-07-20T00:00:00Z" },
        kpis: { currentMrrMinor: 1000, currentArrMinor: 12000, trailingTpvMinor: 900000, trailingSuccessRatePercent: 97.5, windowDays: 30, asOf: "2026-07-20T00:00:00Z" },
      });
    }
    if (u.endsWith("/v1/treasury/rules") && method === "GET") {
      return json([{ id: "rule_1", name: "Sweep to bank", sourceAccountCode: "settlement", targetAccountCode: "bank", trigger: "THRESHOLD", thresholdMinor: 500000, schedule: null, keepMinor: 100000, currency: "INR", status: "ACTIVE", createdAt: "2026-07-01T00:00:00Z", updatedAt: "2026-07-01T00:00:00Z" }]);
    }
    if (u.endsWith("/v1/treasury/sweeps/run") && method === "POST") {
      return json({ evaluated: 1, fired: 1, totalSweptMinor: 400000, executions: [{ id: "sw_1", ruleId: "rule_1", amountMinor: 400000, sourceBalanceBeforeMinor: 500000, ledgerEntryId: "le_1", createdAt: "2026-07-20T00:00:00Z" }] });
    }
    if (u.endsWith("/v1/payroll/batches") && method === "GET") {
      return json([{ id: "pb_1", currency: "INR", period: "2026-07", status: "APPROVED", lineCount: 2, totalGrossMinor: 200000, totalNetMinor: 180000, paidCount: 2, failedCount: 0, description: "July" }]);
    }
    if (u.includes("/v1/aml/alerts")) {
      return json([{ id: "al_1", subjectRef: "cust_1", transactionRef: "tx_1", ruleCode: "STRUCTURING", category: "AML", riskScore: 82, severity: "HIGH", status: "OPEN", caseId: null, createdAt: "2026-07-19T00:00:00Z" }]);
    }
    if (u.endsWith("/v1/fraud/decisions") && method === "GET") {
      return json([{ id: "fd_1", paymentId: "pay_1", score: 12, decision: "ALLOW", model: "sandbox", createdAt: "2026-07-19T00:00:00Z" }]);
    }
    if (u.endsWith("/v1/copilot/query") && method === "POST") {
      return json({ conversationId: "c_1", messageId: "msg_1", surface: "query", question: "hi", answer: "42", figures: [], citations: [], confidence: 0.9, fellBack: false, requiresHumanReview: false, aiDecisionId: null, model: "sandbox", sandbox: true });
    }
    if (u.endsWith("/v1/agentic/mandates") && method === "GET") {
      return json([{ id: "am_1", agentId: "agent_1", label: "Ops bot", maxTxnMinor: 100000, cumulativeCapMinor: 1000000, spentMinor: 0, remainingMinor: 1000000, allowedOperations: ["payout"], allowedPayees: [], validFrom: null, expiresAt: null, status: "ACTIVE", createdAt: "2026-07-01T00:00:00Z", revokedAt: null }]);
    }
    if (u.endsWith("/v1/gst/classify") && method === "POST") {
      return json({ decisionId: "d_1", model: "sandbox", source: "RULES", fellBack: true, requiresReview: false, confidence: 0.8, explanation: "matched", suggestions: [{ hsnSac: "998314", kind: "SAC", gstRate: 18, confidence: 0.8, label: "IT services" }] });
    }
    return json({}, 404);
  }) as unknown as typeof fetch;
}

function client(): QeetPayClient {
  return new QeetPayClient({ baseUrl: "http://api.test", apiKey: "qp_test_x", fetch: router() });
}

function wrapper(c: QeetPayClient) {
  return ({ children }: { children: ReactNode }) => <QeetPayProvider client={c}>{children}</QeetPayProvider>;
}

describe("new query hooks", () => {
  it("useComplianceHealth loads the snapshot", async () => {
    const { result } = renderHook(() => useComplianceHealth(), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.health?.overallStatus).toBe("ATTENTION");
    expect(result.current.health?.kpis.trailingSuccessRatePercent).toBe(97.5);
  });

  it("useTreasuryRules lists rules", async () => {
    const { result } = renderHook(() => useTreasuryRules(), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.rules[0]?.name).toBe("Sweep to bank");
  });

  it("usePayrollBatches lists batches", async () => {
    const { result } = renderHook(() => usePayrollBatches(), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.batches[0]?.totalNetMinor).toBe(180000);
  });

  it("useAmlAlerts filters by status", async () => {
    const { result } = renderHook(() => useAmlAlerts("OPEN"), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.alerts[0]?.severity).toBe("HIGH");
  });

  it("useFraudDecisions lists decisions", async () => {
    const { result } = renderHook(() => useFraudDecisions(), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.decisions[0]?.decision).toBe("ALLOW");
  });

  it("useAgentMandates lists mandates", async () => {
    const { result } = renderHook(() => useAgentMandates(), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.mandates[0]?.remainingMinor).toBe(1000000);
  });
});

describe("new mutation hooks", () => {
  it("useRunSweeps runs the engine", async () => {
    const { result } = renderHook(() => useRunSweeps(), { wrapper: wrapper(client()) });
    await act(async () => {
      const run = await result.current.runSweeps();
      expect(run.totalSweptMinor).toBe(400000);
    });
    expect(result.current.result?.fired).toBe(1);
  });

  it("useCopilotAsk asks a question", async () => {
    const { result } = renderHook(() => useCopilotAsk(), { wrapper: wrapper(client()) });
    await act(async () => {
      const answer = await result.current.ask("what is my mrr?");
      expect(answer.answer).toBe("42");
    });
    expect(result.current.answer?.conversationId).toBe("c_1");
  });

  it("useHsnClassify classifies a description", async () => {
    const { result } = renderHook(() => useHsnClassify(), { wrapper: wrapper(client()) });
    await act(async () => {
      const c = await result.current.classify("cloud software subscription");
      expect(c.suggestions[0]?.hsnSac).toBe("998314");
    });
    expect(result.current.result?.suggestions[0]?.gstRate).toBe(18);
  });
});
