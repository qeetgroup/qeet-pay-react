/**
 * Wire types for the Qeet Pay REST API. Field names mirror the backend's Jackson
 * JSON exactly (camelCase). **Money is always integer minor units** — paise for INR
 * — carried on `*Minor` fields; format with `formatMoney` and never do float math on
 * it. Timestamps are RFC-3339 strings.
 */

/** An amount in integer minor units (paise for INR). */
export type Paise = number;

/** Acceptance rail (Phase-1 subset; sandbox provider simulates the rails). */
export type PaymentMethod = "UPI" | "CARD" | "NET_BANKING" | "WALLET";

/** Payment lifecycle (TAD §4.1). */
export type PaymentStatus = "CREATED" | "AUTHORIZED" | "CAPTURED" | "FAILED" | "CANCELLED";

/** Refund outcome. */
export type RefundStatus = "SUCCEEDED" | "FAILED";

/** Payment-link lifecycle. */
export type PaymentLinkStatus = "ACTIVE" | "PAID" | "EXPIRED" | "CANCELLED";

// ── Payment links (Module 01) ────────────────────────────────────────────────

/** A shareable payment link (`LinkView`). `amountMinor` is `null` for open-amount links. */
export interface PaymentLink {
  id: string;
  code: string;
  title: string;
  amountMinor: Paise | null;
  currency: string;
  reference: string | null;
  status: PaymentLinkStatus;
  paymentId: string | null;
  expiresAt: string | null;
  createdAt: string;
  paidAt: string | null;
}

/** Body for `POST /v1/payment-links`. Omit `amountMinor` for an open-amount link. */
export interface CreatePaymentLinkInput {
  title: string;
  amountMinor?: Paise;
  currency: string;
  reference?: string;
  /** RFC-3339 timestamp. */
  expiresAt?: string;
}

/** Body for `POST /v1/payment-links/{code}/pay`. `amountMinor` is required only for open-amount links. */
export interface PayLinkInput {
  method: PaymentMethod;
  amountMinor?: Paise;
  /** Force the sandbox provider to fail — for testing the failure path. */
  simulateFailure?: boolean;
}

// ── Payments (Module 01) ─────────────────────────────────────────────────────

/** A payment (`PaymentView`). */
export interface Payment {
  id: string;
  amountMinor: Paise;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  providerPaymentId: string | null;
  ledgerEntryId: string | null;
}

/** Body for `POST /v1/payments`. */
export interface CreatePaymentInput {
  amountMinor: Paise;
  currency: string;
  method: PaymentMethod;
  description?: string;
  /** Force the sandbox provider to fail — for testing the failure path. */
  simulateFailure?: boolean;
}

/** A refund (`RefundView`). */
export interface Refund {
  id: string;
  paymentId: string;
  amountMinor: Paise;
  status: RefundStatus;
  ledgerEntryId: string | null;
}

/** Body for `POST /v1/payments/{id}/refund`. */
export interface RefundInput {
  amountMinor: Paise;
  reason?: string;
}

// ── GST invoices (Module 05) ─────────────────────────────────────────────────

/** One line of a GST invoice (`LineView`). */
export interface GstInvoiceLine {
  description: string;
  hsnSac: string;
  taxableMinor: Paise;
  cgstMinor: Paise;
  sgstMinor: Paise;
  igstMinor: Paise;
  lineTotalMinor: Paise;
}

/** A GST invoice (`InvoiceView`). `lines` is empty on the header-only pay response. */
export interface GstInvoice {
  id: string;
  invoiceNumber: string;
  supplyType: string;
  status: string;
  taxableMinor: Paise;
  cgstMinor: Paise;
  sgstMinor: Paise;
  igstMinor: Paise;
  totalGstMinor: Paise;
  totalMinor: Paise;
  ledgerEntryId: string | null;
  lines: GstInvoiceLine[];
}

/** One input line for `POST /v1/gst/invoices`. `gstRate` is a whole-number percent (e.g. 18). */
export interface GstInvoiceLineInput {
  description: string;
  hsnSac: string;
  quantity: number;
  unitPriceMinor: Paise;
  gstRate: number;
}

/** Body for `POST /v1/gst/invoices`. */
export interface CreateGstInvoiceInput {
  supplierGstin: string;
  buyerGstin?: string;
  placeOfSupply: string;
  currency: string;
  lines: GstInvoiceLineInput[];
}

// ── Analytics ────────────────────────────────────────────────────────────────

/** A time bucket of total processed value (`TpvBucket`). */
export interface TpvBucket {
  period: string;
  totalMinor: Paise;
  txCount: number;
}

/** Payment success rate over a window (`SuccessRate`). */
export interface SuccessRate {
  captured: number;
  failed: number;
  ratePercent: number;
}

/** One row of the MRR movement waterfall (`MrrWaterfallRow`). */
export interface MrrWaterfallRow {
  period: string;
  newMrr: Paise;
  expansion: Paise;
  contraction: Paise;
  churn: Paise;
  reactivation: Paise;
  netChange: Paise;
}

/** Current MRR + ARR snapshot (`ArrView`). */
export interface ArrView {
  mrrMinor: Paise;
  arrMinor: Paise;
}

/** One day of a cash-flow projection (`ForecastPoint`). */
export interface ForecastPoint {
  day: number;
  date: string;
  projectedBalanceMinor: Paise;
}

/** A settlement-balance projection + working-capital recommendation (`CashFlowForecast`). */
export interface CashFlowForecast {
  startingBalanceMinor: Paise;
  avgDailyNetMinor: Paise;
  horizonDays: number;
  projectedEndBalanceMinor: Paise;
  recommendation: string;
  points: ForecastPoint[];
}

/** Query params for the time-ranged analytics endpoints. `from`/`to` are RFC-3339 strings. */
export interface AnalyticsRange {
  from: string;
  to: string;
}

// ── Compliance health (Analytics) ────────────────────────────────────────────

/** Reconciliation posture — settlement matching + nodal-balance safety (`ReconHealth`). */
export interface ReconHealth {
  totalSettlements: number;
  reconciledCount: number;
  discrepancyCount: number;
  pendingCount: number;
  nodalBalanceMinor: Paise;
  nodalHealthy: boolean;
  status: string;
  asOf: string;
}

/** GST-return filing posture (`FilingSummary`). */
export interface FilingSummary {
  totalReturns: number;
  filedCount: number;
  preparedCount: number;
  draftCount: number;
  errorCount: number;
  totalTaxFiledMinor: Paise;
  latestFiledPeriod: string | null;
  status: string;
  asOf: string;
}

/** Fraud-scoring posture (`FraudPosture`). */
export interface FraudPosture {
  scoringEnabled: boolean;
  mode: string;
  description: string;
  asOf: string;
}

/** KYB onboarding posture (`KybOnboarding`). */
export interface KybOnboarding {
  overallStatus: string;
  panStatus: string;
  gstinStatus: string;
  bankStatus: string;
  onboardingComplete: boolean;
  verifiedAt: string | null;
  asOf: string;
}

/** Headline financial KPIs over the window (`FinancialKpis`). */
export interface FinancialKpis {
  currentMrrMinor: Paise;
  currentArrMinor: Paise;
  trailingTpvMinor: Paise;
  trailingSuccessRatePercent: number;
  windowDays: number;
  asOf: string;
}

/** A cross-module compliance snapshot for a merchant (`ComplianceHealth`, `GET /v1/analytics/compliance-health`). */
export interface ComplianceHealth {
  merchantId: string;
  generatedAt: string;
  /** Roll-up status across sections, e.g. "HEALTHY" / "ATTENTION" / "ACTION_REQUIRED". */
  overallStatus: string;
  reconciliation: ReconHealth;
  filing: FilingSummary;
  fraud: FraudPosture;
  kyb: KybOnboarding;
  kpis: FinancialKpis;
}

// ── Treasury / auto-sweeps ───────────────────────────────────────────────────

/** How a sweep rule fires. */
export type SweepTrigger = "THRESHOLD" | "SCHEDULE";

/** An auto-sweep rule (`RuleView`). `thresholdMinor`/`schedule`/`keepMinor` depend on the trigger. */
export interface TreasuryRule {
  id: string;
  name: string;
  sourceAccountCode: string;
  targetAccountCode: string;
  trigger: string;
  thresholdMinor: Paise | null;
  schedule: string | null;
  keepMinor: Paise | null;
  currency: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

/** Body for `POST /v1/treasury/rules`. */
export interface CreateTreasuryRuleInput {
  name: string;
  sourceAccountCode: string;
  targetAccountCode: string;
  trigger: SweepTrigger;
  /** Required for `THRESHOLD` rules — sweep once the source balance exceeds this. */
  thresholdMinor?: Paise;
  /** Cron-like schedule string, for `SCHEDULE` rules. */
  schedule?: string;
  /** Minimum balance to leave in the source account after a sweep. */
  keepMinor?: Paise;
}

/** One executed sweep (`SweepExecutionView`). */
export interface SweepExecution {
  id: string;
  ruleId: string;
  amountMinor: Paise;
  sourceBalanceBeforeMinor: Paise;
  ledgerEntryId: string | null;
  createdAt: string;
}

/** The result of running the sweep engine once (`SweepRunView`, `POST /v1/treasury/sweeps/run`). */
export interface SweepRun {
  evaluated: number;
  fired: number;
  totalSweptMinor: Paise;
  executions: SweepExecution[];
}

/** An idle-cash / working-capital recommendation (`IdleCashRecommendation`, `GET /v1/treasury/recommendations`). */
export interface IdleCashRecommendation {
  settlementBalanceMinor: Paise;
  suggestedBufferMinor: Paise;
  idleCashMinor: Paise;
  avgDailyNetMinor: Paise;
  projectedEndBalanceMinor: Paise;
  horizonDays: number;
  recommendation: string;
}

// ── Payroll batches ──────────────────────────────────────────────────────────

/** A payroll batch, list-row shape (`PayrollBatchSummaryView`, `GET /v1/payroll/batches`). */
export interface PayrollBatchSummary {
  id: string;
  currency: string;
  period: string | null;
  status: string;
  lineCount: number;
  totalGrossMinor: Paise;
  totalNetMinor: Paise;
  paidCount: number;
  failedCount: number;
  description: string | null;
}

// ── AML alerts ───────────────────────────────────────────────────────────────

/** AML alert lifecycle, usable as a filter on `GET /v1/aml/alerts`. */
export type AmlAlertStatus = "OPEN" | "DISMISSED" | "ESCALATED";

/** A transaction-monitoring / screening alert (`AlertView`). */
export interface AmlAlert {
  id: string;
  subjectRef: string | null;
  transactionRef: string | null;
  ruleCode: string;
  category: string;
  riskScore: number;
  severity: string;
  status: string;
  caseId: string | null;
  createdAt: string;
}

// ── Fraud decisions ──────────────────────────────────────────────────────────

/** A fraud-scoring decision, list-row shape (`DecisionSummary`, `GET /v1/fraud/decisions`). */
export interface FraudDecisionSummary {
  id: string;
  paymentId: string;
  score: number;
  decision: string;
  model: string;
  createdAt: string;
}

/** One contributing factor of a fraud decision (`FraudReason`). */
export interface FraudReason {
  feature: string;
  contribution: number;
  value: number;
  reason: string;
}

/** A fraud decision with its top contributing reasons (`DecisionView`, `GET /v1/fraud/decisions/{id}`). */
export interface FraudDecision {
  id: string;
  paymentId: string;
  score: number;
  decision: string;
  model: string;
  topReasons: FraudReason[];
  aiDecisionId: string | null;
  createdAt: string;
}

// ── Copilot ──────────────────────────────────────────────────────────────────

/** Which copilot surface a question is asked against. */
export type CopilotSurface = "treasury" | "reconciliation" | "query";

/** Body for a copilot ask (`AskRequest`). Pass `conversationId` to continue a thread. */
export interface CopilotAskInput {
  question: string;
  conversationId?: string;
}

/** A structured figure returned alongside a copilot answer (`Figure`). */
export interface CopilotFigure {
  key: string;
  label: string;
  /** Loosely typed on the wire — a number, string, or money value. */
  value: unknown;
  unit: string | null;
}

/** A copilot answer with figures, citations and AI-governance metadata (`CopilotAnswer`). */
export interface CopilotAnswer {
  conversationId: string;
  messageId: string;
  surface: string;
  question: string;
  answer: string;
  figures: CopilotFigure[];
  citations: string[];
  confidence: number;
  fellBack: boolean;
  requiresHumanReview: boolean;
  aiDecisionId: string | null;
  model: string;
  sandbox: boolean;
}

// ── Agentic mandates ─────────────────────────────────────────────────────────

/** A spend mandate delegated to an AI agent (`MandateView`, `GET /v1/agentic/mandates`). */
export interface AgentMandate {
  id: string;
  agentId: string;
  label: string | null;
  maxTxnMinor: Paise;
  cumulativeCapMinor: Paise;
  spentMinor: Paise;
  remainingMinor: Paise;
  allowedOperations: string[];
  allowedPayees: string[];
  validFrom: string | null;
  expiresAt: string | null;
  status: string;
  createdAt: string;
  revokedAt: string | null;
}

/** Body for `POST /v1/agentic/mandates` — issue a mandate to an agent. */
export interface IssueAgentMandateInput {
  agentId: string;
  label?: string;
  /** Per-transaction ceiling (paise). */
  maxTxnMinor: Paise;
  /** Lifetime cumulative cap (paise). */
  cumulativeCapMinor: Paise;
  allowedOperations?: string[];
  allowedPayees?: string[];
  /** RFC-3339 timestamps. */
  validFrom?: string;
  expiresAt?: string;
}

// ── GST HSN/SAC classification ───────────────────────────────────────────────

/** Body for `POST /v1/gst/classify`. */
export interface HsnClassifyInput {
  description: string;
}

/** One suggested HSN/SAC code with its GST rate (`HsnSuggestion`). */
export interface HsnSuggestion {
  hsnSac: string;
  kind: string;
  /** Whole-number GST percent (e.g. 18). */
  gstRate: number;
  confidence: number;
  label: string;
}

/** An AI HSN/SAC classification result (`ClassificationResult`, `POST /v1/gst/classify`). */
export interface HsnClassification {
  decisionId: string | null;
  model: string;
  source: string;
  fellBack: boolean;
  requiresReview: boolean;
  confidence: number;
  explanation: string;
  suggestions: HsnSuggestion[];
}
