import { describe, expect, it } from "vitest";
import { ApiError, QeetPayClient } from "@/index.js";

interface Cap {
  url?: string;
  init?: RequestInit;
}

function mockFetch(status: number, body: string, cap: Cap, contentType = "application/json"): typeof fetch {
  return (async (url: string | URL | Request, init?: RequestInit) => {
    cap.url = String(url);
    cap.init = init;
    return new Response(body, { status, headers: { "x-request-id": "req_test", "content-type": contentType } });
  }) as unknown as typeof fetch;
}

const base = { baseUrl: "http://api.test", apiKey: "qp_test_abc" };

describe("QeetPayClient", () => {
  it("requires at least one credential", () => {
    expect(() => new QeetPayClient({})).toThrow(/apiKey/);
  });

  it("defaults the base URL to local dev", () => {
    const client = new QeetPayClient({ apiKey: "qp_test_x" });
    expect(client.getBaseUrl()).toBe("http://localhost:4201");
  });

  it("creates a payment, sending the X-Api-Key header and JSON body", async () => {
    const cap: Cap = {};
    const body = `{"id":"pay_1","amountMinor":236000,"currency":"INR","method":"UPI","status":"AUTHORIZED","providerPaymentId":"prov_1","ledgerEntryId":null}`;
    const client = new QeetPayClient({ ...base, fetch: mockFetch(201, body, cap) });
    const payment = await client.createPayment({ amountMinor: 236000, currency: "INR", method: "UPI" });
    expect(cap.url).toBe("http://api.test/v1/payments");
    expect(cap.init?.method).toBe("POST");
    expect((cap.init?.headers as Record<string, string>)["x-api-key"]).toBe("qp_test_abc");
    expect(JSON.parse(String(cap.init?.body))).toMatchObject({ amountMinor: 236000, method: "UPI" });
    expect(payment.id).toBe("pay_1");
    expect(payment.amountMinor).toBe(236000);
  });

  it("forwards the Idempotency-Key on capture", async () => {
    const cap: Cap = {};
    const body = `{"id":"pay_1","amountMinor":100,"currency":"INR","method":"UPI","status":"CAPTURED","providerPaymentId":null,"ledgerEntryId":"le_1"}`;
    const client = new QeetPayClient({ ...base, fetch: mockFetch(200, body, cap) });
    await client.capturePayment("pay_1", "idem-123");
    expect(cap.url).toBe("http://api.test/v1/payments/pay_1/capture");
    expect((cap.init?.headers as Record<string, string>)["idempotency-key"]).toBe("idem-123");
  });

  it("pays a payment link by code", async () => {
    const cap: Cap = {};
    const body = `{"id":"lnk_1","code":"AbC123","title":"Invoice","amountMinor":50000,"currency":"INR","reference":null,"status":"PAID","paymentId":"pay_9","expiresAt":null,"createdAt":"2026-07-14T00:00:00Z","paidAt":"2026-07-14T00:01:00Z"}`;
    const client = new QeetPayClient({ ...base, fetch: mockFetch(200, body, cap) });
    const link = await client.payPaymentLink("AbC123", { method: "UPI" });
    expect(cap.url).toBe("http://api.test/v1/payment-links/AbC123/pay");
    expect(link.status).toBe("PAID");
  });

  it("finds a payment link by code via the list endpoint", async () => {
    const cap: Cap = {};
    const body = `[{"id":"lnk_1","code":"AbC123","title":"T","amountMinor":50000,"currency":"INR","reference":null,"status":"ACTIVE","paymentId":null,"expiresAt":null,"createdAt":"2026-07-14T00:00:00Z","paidAt":null}]`;
    const client = new QeetPayClient({ ...base, fetch: mockFetch(200, body, cap) });
    const link = await client.getPaymentLinkByCode("AbC123");
    expect(cap.url).toBe("http://api.test/v1/payment-links");
    expect(link.id).toBe("lnk_1");
    await expect(client.getPaymentLinkByCode("missing")).rejects.toMatchObject({ status: 404 });
  });

  it("builds analytics query params", async () => {
    const cap: Cap = {};
    const client = new QeetPayClient({ ...base, fetch: mockFetch(200, `[]`, cap) });
    await client.mrr({ from: "2026-01-01T00:00:00Z", to: "2026-07-01T00:00:00Z" });
    expect(cap.url).toBe("http://api.test/v1/analytics/mrr?from=2026-01-01T00%3A00%3A00Z&to=2026-07-01T00%3A00%3A00Z");
  });

  it("parses an RFC-7807 problem into a typed ApiError", async () => {
    const cap: Cap = {};
    const problem = `{"type":"about:blank","title":"Validation failed","status":400,"errors":{"amountMinor":"must be positive"}}`;
    const client = new QeetPayClient({ ...base, fetch: mockFetch(400, problem, cap, "application/problem+json") });
    try {
      await client.createPayment({ amountMinor: -1, currency: "INR", method: "UPI" });
      throw new Error("expected to throw");
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      const err = e as ApiError;
      expect(err.status).toBe(400);
      expect(err.title).toBe("Validation failed");
      expect(err.isValidation()).toBe(true);
      expect(err.errors?.amountMinor).toBe("must be positive");
      expect(err.requestId).toBe("req_test");
    }
  });

  it("falls back to a status-only ApiError for a non-JSON body", async () => {
    const cap: Cap = {};
    const client = new QeetPayClient({ ...base, fetch: mockFetch(401, "Invalid API key", cap, "text/plain") });
    await expect(client.getPayment("x")).rejects.toMatchObject({ status: 401, code: "http_401" });
  });
});
