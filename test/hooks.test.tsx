import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  QeetPayClient,
  QeetPayProvider,
  useAnalytics,
  useCreatePayment,
  useMrr,
  usePayment,
  usePaymentLink,
} from "@/index.js";

/** A fetch that routes by URL + method, returning canned JSON. */
function router(): typeof fetch {
  return (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    const method = (init?.method ?? "GET").toUpperCase();
    const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status });

    if (u.endsWith("/v1/payment-links") && method === "GET") {
      return json([{ id: "lnk_1", code: "AbC", title: "T", amountMinor: 50000, currency: "INR", reference: null, status: "ACTIVE", paymentId: null, expiresAt: null, createdAt: "2026-07-14T00:00:00Z", paidAt: null }]);
    }
    if (u.includes("/v1/payments/") && method === "GET") {
      return json({ id: "pay_1", amountMinor: 100, currency: "INR", method: "UPI", status: "CAPTURED", providerPaymentId: null, ledgerEntryId: "le_1" });
    }
    if (u.endsWith("/v1/payments") && method === "POST") {
      return json({ id: "pay_new", amountMinor: 100, currency: "INR", method: "UPI", status: "AUTHORIZED", providerPaymentId: null, ledgerEntryId: null }, 201);
    }
    if (u.includes("/v1/analytics/mrr")) {
      return json([{ period: "2026-01-01T00:00:00Z", newMrr: 1000, expansion: 0, contraction: 0, churn: 0, reactivation: 0, netChange: 1000 }]);
    }
    if (u.endsWith("/v1/analytics/arr")) {
      return json({ mrrMinor: 1000, arrMinor: 12000 });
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

describe("query hooks", () => {
  it("usePaymentLink resolves a link by code", async () => {
    const { result } = renderHook(() => usePaymentLink("AbC"), { wrapper: wrapper(client()) });
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.link?.id).toBe("lnk_1");
  });

  it("usePayment loads one payment", async () => {
    const { result } = renderHook(() => usePayment("pay_1"), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.payment?.status).toBe("CAPTURED"));
  });

  it("usePayment is disabled for a falsy id", async () => {
    const { result } = renderHook(() => usePayment(null), { wrapper: wrapper(client()) });
    expect(result.current.loading).toBe(false);
    expect(result.current.payment).toBeUndefined();
  });

  it("useMrr loads the waterfall", async () => {
    const { result } = renderHook(() => useMrr({ from: "2026-01-01T00:00:00Z", to: "2026-07-01T00:00:00Z" }), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.rows[0]?.newMrr).toBe(1000);
  });

  it("useAnalytics loads the ARR snapshot", async () => {
    const { result } = renderHook(() => useAnalytics(), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.arr?.arrMinor).toBe(12000));
  });
});

describe("useCreatePayment", () => {
  it("creates a payment and tracks state", async () => {
    const { result } = renderHook(() => useCreatePayment(), { wrapper: wrapper(client()) });
    expect(result.current.loading).toBe(false);

    await act(async () => {
      const p = await result.current.createPayment({ amountMinor: 100, currency: "INR", method: "UPI" });
      expect(p.id).toBe("pay_new");
    });
    expect(result.current.payment?.id).toBe("pay_new");
    expect(result.current.error).toBeUndefined();

    act(() => result.current.reset());
    expect(result.current.payment).toBeUndefined();
  });
});

describe("provider guard", () => {
  it("throws when a hook is used outside a provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => usePayment("x"))).toThrow(/QeetPayProvider/);
    spy.mockRestore();
  });
});
