import type { CSSProperties } from "react";

export interface PaymentStatusBadgeProps {
  /**
   * A Qeet Pay lifecycle status — a `PaymentStatus`, `PaymentLinkStatus`,
   * `RefundStatus`, or invoice status. Unknown values render neutral.
   */
  status: string;
  /** Appended to the built-in class name for external styling. */
  className?: string;
}

type Tone = "success" | "pending" | "warning" | "danger" | "neutral";

const TONE: Record<Tone, { bg: string; fg: string }> = {
  success: { bg: "#dcfce7", fg: "#166534" },
  pending: { bg: "#dbeafe", fg: "#1e40af" },
  warning: { bg: "#fef3c7", fg: "#92400e" },
  danger: { bg: "#fee2e2", fg: "#991b1b" },
  neutral: { bg: "#e5e7eb", fg: "#374151" },
};

const STATUS_TONE: Record<string, Tone> = {
  // Payments
  CREATED: "pending",
  AUTHORIZED: "pending",
  CAPTURED: "success",
  FAILED: "danger",
  CANCELLED: "danger",
  // Payment links
  ACTIVE: "pending",
  PAID: "success",
  EXPIRED: "neutral",
  // Refunds
  SUCCEEDED: "success",
  // Invoices
  DRAFT: "neutral",
  ISSUED: "pending",
  PENDING: "pending",
  OVERDUE: "danger",
  VOID: "neutral",
  // Compliance health / KYB
  HEALTHY: "success",
  VERIFIED: "success",
  ATTENTION: "warning",
  ACTION_REQUIRED: "danger",
  // AML alerts
  OPEN: "warning",
  ESCALATED: "danger",
  DISMISSED: "neutral",
};

function toneFor(status: string): Tone {
  return STATUS_TONE[status.toUpperCase()] ?? "neutral";
}

function label(status: string): string {
  // "NET_BANKING" → "Net banking", "CAPTURED" → "Captured".
  const words = status.toLowerCase().replace(/_/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const baseStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  padding: "2px 10px",
  borderRadius: "9999px",
  fontSize: "12px",
  fontWeight: 600,
  lineHeight: "18px",
  letterSpacing: "0.01em",
  whiteSpace: "nowrap",
};

/** A small pill that colors a Qeet Pay status (green = settled, blue = in-flight, red = failed). */
export function PaymentStatusBadge({ status, className }: PaymentStatusBadgeProps) {
  const tone = TONE[toneFor(status)];
  return (
    <span
      className={["qp-status", className].filter(Boolean).join(" ")}
      style={{ ...baseStyle, background: tone.bg, color: tone.fg }}
      data-status={status}
    >
      {label(status)}
    </span>
  );
}
