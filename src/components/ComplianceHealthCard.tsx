import type { CSSProperties, ReactNode } from "react";
import { useComplianceHealth } from "@/hooks/useComplianceHealth.js";
import type { ComplianceHealth } from "@/types.js";
import { formatMoney } from "./format.js";
import { PaymentStatusBadge } from "./PaymentStatusBadge.js";

export interface ComplianceHealthCardProps {
  /**
   * A pre-fetched snapshot. When omitted, the card fetches its own via
   * `useComplianceHealth` (requires a `<QeetPayProvider>`).
   */
  health?: ComplianceHealth;
  /** Trailing window (days) for the KPIs when self-fetching. Default 30. */
  windowDays?: number;
  /** Heading. Default "Compliance health". */
  title?: ReactNode;
  /** Appended to the built-in class name for external styling. */
  className?: string;
}

const cardStyle: CSSProperties = {
  boxSizing: "border-box",
  width: "100%",
  maxWidth: "420px",
  padding: "20px",
  border: "1px solid rgba(0,0,0,0.1)",
  borderRadius: "14px",
  background: "#fff",
  color: "#111827",
  fontFamily: "inherit",
};
const headerRowStyle: CSSProperties = { display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" };
const titleStyle: CSSProperties = { margin: 0, fontSize: "15px", fontWeight: 600, flex: 1, minWidth: 0 };
const rowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "8px",
  padding: "8px 0",
  borderTop: "1px solid rgba(0,0,0,0.06)",
};
const labelStyle: CSSProperties = { fontSize: "13px", opacity: 0.8 };
const kpiGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "10px",
  marginTop: "16px",
  paddingTop: "12px",
  borderTop: "1px solid rgba(0,0,0,0.06)",
};
const kpiLabelStyle: CSSProperties = { fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.04em", opacity: 0.6 };
const kpiValueStyle: CSSProperties = { fontSize: "16px", fontWeight: 700, lineHeight: 1.2 };
const stateStyle: CSSProperties = { padding: "24px 0", textAlign: "center", fontSize: "14px", opacity: 0.65 };

function Section({ label, status }: { label: string; status: string }) {
  return (
    <div style={rowStyle}>
      <span style={labelStyle}>{label}</span>
      <PaymentStatusBadge status={status} />
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div style={kpiLabelStyle}>{label}</div>
      <div style={kpiValueStyle}>{value}</div>
    </div>
  );
}

/**
 * A compact dashboard card summarizing a merchant's compliance posture — the overall
 * roll-up plus per-section status (reconciliation, GST filing, fraud, KYB) and the
 * headline financial KPIs. Pass a `health` snapshot, or let it fetch its own inside a
 * `<QeetPayProvider>`. Restyle via the `qp-*` classes.
 */
export function ComplianceHealthCard({ health: provided, windowDays = 30, title, className }: ComplianceHealthCardProps) {
  // Hooks must run unconditionally; when `provided`, the fetched value is ignored.
  const { health: fetched, loading, error } = useComplianceHealth(windowDays);
  const health = provided ?? fetched;

  const wrapperClass = ["qp-compliance-health", className].filter(Boolean).join(" ");

  if (!health) {
    if (!provided && loading) {
      return (
        <div className={wrapperClass} style={cardStyle}>
          <div style={stateStyle}>Loading…</div>
        </div>
      );
    }
    return (
      <div className={wrapperClass} style={cardStyle}>
        <div style={{ ...stateStyle, color: "#991b1b" }} role="alert">
          {error?.message ?? "Compliance data unavailable."}
        </div>
      </div>
    );
  }

  const { reconciliation, filing, fraud, kyb, kpis } = health;

  return (
    <div className={wrapperClass} style={cardStyle}>
      <div style={headerRowStyle}>
        <h3 style={titleStyle}>{title ?? "Compliance health"}</h3>
        <PaymentStatusBadge status={health.overallStatus} />
      </div>

      <Section label="Reconciliation" status={reconciliation.status} />
      <Section label="GST filing" status={filing.status} />
      <Section label="Fraud scoring" status={fraud.scoringEnabled ? "HEALTHY" : "ATTENTION"} />
      <Section label="KYB" status={kyb.overallStatus} />

      <div style={kpiGridStyle}>
        <Kpi label="MRR" value={formatMoney(kpis.currentMrrMinor)} />
        <Kpi label="ARR" value={formatMoney(kpis.currentArrMinor)} />
        <Kpi label={`TPV (${kpis.windowDays}d)`} value={formatMoney(kpis.trailingTpvMinor)} />
        <Kpi label="Success rate" value={`${kpis.trailingSuccessRatePercent.toFixed(1)}%`} />
      </div>
    </div>
  );
}
