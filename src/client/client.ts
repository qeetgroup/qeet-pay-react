import { ApiError, type ProblemDetail } from "@/errors.js";
import type {
  AgentMandate,
  AmlAlert,
  AmlAlertStatus,
  AnalyticsRange,
  ArrView,
  CashFlowForecast,
  ComplianceHealth,
  CopilotAnswer,
  CopilotAskInput,
  CopilotSurface,
  CreateGstInvoiceInput,
  CreatePaymentInput,
  CreatePaymentLinkInput,
  CreateTreasuryRuleInput,
  FraudDecision,
  FraudDecisionSummary,
  GstInvoice,
  HsnClassification,
  HsnClassifyInput,
  IdleCashRecommendation,
  IssueAgentMandateInput,
  MrrWaterfallRow,
  Payment,
  PaymentLink,
  PayLinkInput,
  PayrollBatchSummary,
  Refund,
  RefundInput,
  SuccessRate,
  SweepExecution,
  SweepRun,
  TpvBucket,
  TreasuryRule,
} from "@/types.js";
import type { QeetPayClientConfig } from "./config.js";

const DEFAULT_BASE_URL = "http://localhost:4201";

interface RequestOptions {
  body?: unknown;
  /** Sent as the `Idempotency-Key` header (capture / refund / invoice pay). */
  idempotencyKey?: string;
  query?: Record<string, string | number | boolean | undefined>;
}

/**
 * A browser client for the Qeet Pay REST API: create and pay payment links, accept
 * and read payments, issue GST invoices, and read analytics. Every method rejects
 * with an `ApiError` (parsed from the RFC-7807 body) on failure. Construct one
 * directly, or let `QeetPayProvider` build and share it.
 */
export class QeetPayClient {
  private readonly baseUrl: string;
  private readonly cfg: QeetPayClientConfig;
  private readonly fetchImpl: typeof fetch;

  constructor(cfg: QeetPayClientConfig) {
    if (!cfg.apiKey && !cfg.publishableKey && !cfg.merchantId && !cfg.getToken) {
      throw new Error("QeetPayClient: one of config.apiKey, config.publishableKey, or config.merchantId is required");
    }
    this.cfg = cfg;
    this.baseUrl = (cfg.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.fetchImpl = cfg.fetch ?? globalThis.fetch.bind(globalThis);
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  /** Resolves the current API key (from `getToken`, then `publishableKey`/`apiKey`). */
  async resolveKey(): Promise<string | undefined> {
    if (this.cfg.getToken) return this.cfg.getToken();
    return this.cfg.publishableKey ?? this.cfg.apiKey;
  }

  private async authHeaders(): Promise<Record<string, string>> {
    const headers: Record<string, string> = {};
    const key = await this.resolveKey();
    if (key) headers["x-api-key"] = key;
    if (this.cfg.merchantId) headers["x-merchant-id"] = this.cfg.merchantId;
    return headers;
  }

  private async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const url = new URL(this.baseUrl + path);
    if (options.query) {
      for (const [k, v] of Object.entries(options.query)) {
        if (v !== undefined) url.searchParams.set(k, String(v));
      }
    }
    const headers: Record<string, string> = { accept: "application/json", ...(await this.authHeaders()) };
    if (options.body !== undefined) headers["content-type"] = "application/json";
    if (options.idempotencyKey) headers["idempotency-key"] = options.idempotencyKey;

    const res = await this.fetchImpl(url.toString(), {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      credentials: "include",
    });

    const requestId = res.headers.get("x-request-id") ?? undefined;
    const text = await res.text();
    if (res.status >= 300) {
      let problem: ProblemDetail | undefined;
      try {
        problem = JSON.parse(text) as ProblemDetail;
      } catch {
        // non-JSON / empty body — fall through to a status-only error
      }
      throw ApiError.fromProblem(res.status, problem, requestId);
    }
    return (text ? JSON.parse(text) : undefined) as T;
  }

  // ── Payment links ──────────────────────────────────────────────────────────

  /** Creates a shareable payment link (`POST /v1/payment-links`). */
  createPaymentLink(input: CreatePaymentLinkInput): Promise<PaymentLink> {
    return this.request<PaymentLink>("POST", "/v1/payment-links", { body: input });
  }

  /** Lists the merchant's payment links (`GET /v1/payment-links`). */
  listPaymentLinks(): Promise<PaymentLink[]> {
    return this.request<PaymentLink[]>("GET", "/v1/payment-links");
  }

  /** Fetches one payment link by its id (`GET /v1/payment-links/{linkId}`). */
  getPaymentLink(linkId: string): Promise<PaymentLink> {
    return this.request<PaymentLink>("GET", `/v1/payment-links/${enc(linkId)}`);
  }

  /**
   * Resolves a payment link by its share `code`. The backend has no public
   * get-by-code route yet, so this lists the merchant's links and finds the match
   * (requires a key that can list links). Rejects with a 404 `ApiError` if absent.
   */
  async getPaymentLinkByCode(code: string): Promise<PaymentLink> {
    const links = await this.listPaymentLinks();
    const found = links.find((l) => l.code === code);
    if (!found) {
      throw new ApiError({ status: 404, title: "Not found", detail: `payment link "${code}" not found` });
    }
    return found;
  }

  /** Pays a payment link by its `code`, capturing a real payment (`POST /v1/payment-links/{code}/pay`). */
  payPaymentLink(code: string, input: PayLinkInput): Promise<PaymentLink> {
    return this.request<PaymentLink>("POST", `/v1/payment-links/${enc(code)}/pay`, { body: input });
  }

  /** Cancels an active link (`POST /v1/payment-links/{linkId}/cancel`). */
  cancelPaymentLink(linkId: string): Promise<PaymentLink> {
    return this.request<PaymentLink>("POST", `/v1/payment-links/${enc(linkId)}/cancel`);
  }

  // ── Payments ───────────────────────────────────────────────────────────────

  /** Creates (and authorizes) a payment (`POST /v1/payments`). */
  createPayment(input: CreatePaymentInput): Promise<Payment> {
    return this.request<Payment>("POST", "/v1/payments", { body: input });
  }

  /** Fetches one payment (`GET /v1/payments/{id}`). */
  getPayment(id: string): Promise<Payment> {
    return this.request<Payment>("GET", `/v1/payments/${enc(id)}`);
  }

  /** Captures an authorized payment (`POST /v1/payments/{id}/capture`); pass an `idempotencyKey` to make it safely replayable. */
  capturePayment(id: string, idempotencyKey?: string): Promise<Payment> {
    return this.request<Payment>("POST", `/v1/payments/${enc(id)}/capture`, { idempotencyKey });
  }

  /** Refunds a captured payment (`POST /v1/payments/{id}/refund`). */
  refundPayment(id: string, input: RefundInput, idempotencyKey?: string): Promise<Refund> {
    return this.request<Refund>("POST", `/v1/payments/${enc(id)}/refund`, { body: input, idempotencyKey });
  }

  /** Lists a payment's refunds (`GET /v1/payments/{id}/refunds`). */
  listRefunds(id: string): Promise<Refund[]> {
    return this.request<Refund[]>("GET", `/v1/payments/${enc(id)}/refunds`);
  }

  // ── GST invoices ───────────────────────────────────────────────────────────

  /** Creates a GST invoice with a computed tax breakup (`POST /v1/gst/invoices`). */
  createGstInvoice(input: CreateGstInvoiceInput): Promise<GstInvoice> {
    return this.request<GstInvoice>("POST", "/v1/gst/invoices", { body: input });
  }

  /** Fetches one GST invoice (`GET /v1/gst/invoices/{id}`). */
  getGstInvoice(id: string): Promise<GstInvoice> {
    return this.request<GstInvoice>("GET", `/v1/gst/invoices/${enc(id)}`);
  }

  /** Marks a GST invoice paid, posting the ledger entry (`POST /v1/gst/invoices/{id}/pay`). */
  payGstInvoice(id: string, idempotencyKey?: string): Promise<GstInvoice> {
    return this.request<GstInvoice>("POST", `/v1/gst/invoices/${enc(id)}/pay`, { idempotencyKey });
  }

  // ── Analytics ──────────────────────────────────────────────────────────────

  /** Total processed value bucketed by period (`GET /v1/analytics/tpv`). */
  tpv(range: AnalyticsRange, granularity = "DAY"): Promise<TpvBucket[]> {
    return this.request<TpvBucket[]>("GET", "/v1/analytics/tpv", { query: { from: range.from, to: range.to, granularity } });
  }

  /** MRR movement waterfall (`GET /v1/analytics/mrr`). */
  mrr(range: AnalyticsRange): Promise<MrrWaterfallRow[]> {
    return this.request<MrrWaterfallRow[]>("GET", "/v1/analytics/mrr", { query: { from: range.from, to: range.to } });
  }

  /** Current MRR + ARR snapshot (`GET /v1/analytics/arr`). */
  arr(): Promise<ArrView> {
    return this.request<ArrView>("GET", "/v1/analytics/arr");
  }

  /** Payment success rate over a window (`GET /v1/analytics/success-rate`). */
  successRate(range: AnalyticsRange, method?: string): Promise<SuccessRate> {
    return this.request<SuccessRate>("GET", "/v1/analytics/success-rate", { query: { from: range.from, to: range.to, method } });
  }

  /** Settlement-balance projection + working-capital recommendation (`GET /v1/analytics/cash-flow-forecast`). */
  cashFlowForecast(horizonDays = 30, windowDays = 30): Promise<CashFlowForecast> {
    return this.request<CashFlowForecast>("GET", "/v1/analytics/cash-flow-forecast", { query: { horizonDays, windowDays } });
  }

  /** Cross-module compliance snapshot: reconciliation, filing, fraud, KYB + KPIs (`GET /v1/analytics/compliance-health`). */
  complianceHealth(windowDays = 30): Promise<ComplianceHealth> {
    return this.request<ComplianceHealth>("GET", "/v1/analytics/compliance-health", { query: { windowDays } });
  }

  // ── Treasury / auto-sweeps ───────────────────────────────────────────────────

  /** Lists the merchant's auto-sweep rules (`GET /v1/treasury/rules`). */
  listTreasuryRules(): Promise<TreasuryRule[]> {
    return this.request<TreasuryRule[]>("GET", "/v1/treasury/rules");
  }

  /** Fetches one sweep rule (`GET /v1/treasury/rules/{ruleId}`). */
  getTreasuryRule(ruleId: string): Promise<TreasuryRule> {
    return this.request<TreasuryRule>("GET", `/v1/treasury/rules/${enc(ruleId)}`);
  }

  /** Creates an auto-sweep rule (`POST /v1/treasury/rules`). */
  createTreasuryRule(input: CreateTreasuryRuleInput): Promise<TreasuryRule> {
    return this.request<TreasuryRule>("POST", "/v1/treasury/rules", { body: input });
  }

  /** Runs the sweep engine once, executing every rule that fires (`POST /v1/treasury/sweeps/run`). */
  runSweeps(): Promise<SweepRun> {
    return this.request<SweepRun>("POST", "/v1/treasury/sweeps/run");
  }

  /** Lists past sweep executions (`GET /v1/treasury/sweeps`). */
  listSweeps(): Promise<SweepExecution[]> {
    return this.request<SweepExecution[]>("GET", "/v1/treasury/sweeps");
  }

  /** Idle-cash / working-capital recommendation (`GET /v1/treasury/recommendations`). */
  treasuryRecommendations(horizonDays = 30, windowDays = 30): Promise<IdleCashRecommendation> {
    return this.request<IdleCashRecommendation>("GET", "/v1/treasury/recommendations", { query: { horizonDays, windowDays } });
  }

  // ── Payroll ──────────────────────────────────────────────────────────────────

  /** Lists the merchant's payroll batches (`GET /v1/payroll/batches`). */
  listPayrollBatches(): Promise<PayrollBatchSummary[]> {
    return this.request<PayrollBatchSummary[]>("GET", "/v1/payroll/batches");
  }

  // ── AML ────────────────────────────────────────────────────────────────────

  /** Lists AML alerts, optionally filtered by status (`GET /v1/aml/alerts`). */
  listAmlAlerts(status?: AmlAlertStatus): Promise<AmlAlert[]> {
    return this.request<AmlAlert[]>("GET", "/v1/aml/alerts", { query: { status } });
  }

  // ── Fraud ────────────────────────────────────────────────────────────────────

  /** Lists recent fraud-scoring decisions (`GET /v1/fraud/decisions`). */
  listFraudDecisions(): Promise<FraudDecisionSummary[]> {
    return this.request<FraudDecisionSummary[]>("GET", "/v1/fraud/decisions");
  }

  /** Fetches one fraud decision with its top reasons (`GET /v1/fraud/decisions/{id}`). */
  getFraudDecision(id: string): Promise<FraudDecision> {
    return this.request<FraudDecision>("GET", `/v1/fraud/decisions/${enc(id)}`);
  }

  // ── Copilot ──────────────────────────────────────────────────────────────────

  /**
   * Asks the finance copilot a question. `surface` picks the endpoint —
   * `treasury`/`reconciliation` map to `/v1/copilot/{surface}/ask`, `query` to the
   * general `/v1/copilot/query`.
   */
  copilotAsk(surface: CopilotSurface, input: CopilotAskInput): Promise<CopilotAnswer> {
    const path = surface === "query" ? "/v1/copilot/query" : `/v1/copilot/${surface}/ask`;
    return this.request<CopilotAnswer>("POST", path, { body: input });
  }

  // ── Agentic mandates ─────────────────────────────────────────────────────────

  /** Lists spend mandates delegated to AI agents (`GET /v1/agentic/mandates`). */
  listAgentMandates(): Promise<AgentMandate[]> {
    return this.request<AgentMandate[]>("GET", "/v1/agentic/mandates");
  }

  /** Issues a spend mandate to an agent (`POST /v1/agentic/mandates`). */
  issueAgentMandate(input: IssueAgentMandateInput): Promise<AgentMandate> {
    return this.request<AgentMandate>("POST", "/v1/agentic/mandates", { body: input });
  }

  // ── GST HSN/SAC classification ───────────────────────────────────────────────

  /** Classifies a line-item description into HSN/SAC code suggestions (`POST /v1/gst/classify`). */
  classifyHsn(input: HsnClassifyInput): Promise<HsnClassification> {
    return this.request<HsnClassification>("POST", "/v1/gst/classify", { body: input });
  }
}

function enc(segment: string): string {
  return encodeURIComponent(segment);
}
