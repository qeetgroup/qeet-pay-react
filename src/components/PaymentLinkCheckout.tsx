import { useState, type CSSProperties, type ReactNode } from "react";
import { usePaymentLink } from "@/hooks/usePaymentLink.js";
import { usePayPaymentLink } from "@/hooks/usePayPaymentLink.js";
import type { PaymentLink, PaymentMethod } from "@/types.js";
import { CheckoutButton } from "./CheckoutButton.js";
import { formatMoney } from "./format.js";
import { PaymentStatusBadge } from "./PaymentStatusBadge.js";

export interface PaymentLinkCheckoutProps {
  /** The payment link's share code. */
  code: string;
  /** Rail to pay with. Default "UPI". */
  method?: PaymentMethod;
  /** Amount for open-amount links (paise). Required when the link has no fixed amount. */
  amountMinor?: number;
  /** Called after the link is paid successfully. */
  onPaid?: (link: PaymentLink) => void;
  /** Called when the pay attempt fails. */
  onError?: (error: Error) => void;
  /** Heading above the amount. Defaults to the link's title. */
  title?: ReactNode;
  /** Appended to the built-in class name for external styling. */
  className?: string;
}

const cardStyle: CSSProperties = {
  boxSizing: "border-box",
  width: "100%",
  maxWidth: "360px",
  padding: "20px",
  border: "1px solid rgba(0,0,0,0.1)",
  borderRadius: "14px",
  background: "#fff",
  color: "#111827",
  fontFamily: "inherit",
};
const headerRowStyle: CSSProperties = { display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" };
const titleStyle: CSSProperties = { margin: 0, fontSize: "14px", fontWeight: 600, flex: 1, minWidth: 0 };
const amountStyle: CSSProperties = { margin: "8px 0 16px", fontSize: "28px", fontWeight: 700, lineHeight: 1.1 };
const stateStyle: CSSProperties = { padding: "24px 0", textAlign: "center", fontSize: "14px", opacity: 0.65 };
const paidStyle: CSSProperties = { margin: "16px 0 0", textAlign: "center", fontSize: "14px", fontWeight: 600, color: "#166534" };

/**
 * A drop-in checkout card for a payment link: it resolves the link by `code`, shows
 * the title + amount and a branded pay button, and captures the payment on click.
 * Must be rendered inside a `<QeetPayProvider>`. Bring your own chrome, or restyle
 * via the `qp-*` classes.
 */
export function PaymentLinkCheckout({
  code,
  method = "UPI",
  amountMinor,
  onPaid,
  onError,
  title,
  className,
}: PaymentLinkCheckoutProps) {
  const { link, loading, error } = usePaymentLink(code);
  const { pay, loading: paying } = usePayPaymentLink();
  const [paid, setPaid] = useState<PaymentLink>();

  const wrapperClass = ["qp-checkout", className].filter(Boolean).join(" ");
  const current = paid ?? link;

  if (loading && !current) {
    return (
      <div className={wrapperClass} style={cardStyle}>
        <div style={stateStyle}>Loading…</div>
      </div>
    );
  }
  if (error && !current) {
    return (
      <div className={wrapperClass} style={cardStyle}>
        <div style={{ ...stateStyle, color: "#991b1b" }} role="alert">
          {error.message}
        </div>
      </div>
    );
  }
  if (!current) {
    return (
      <div className={wrapperClass} style={cardStyle}>
        <div style={stateStyle}>Payment link not found.</div>
      </div>
    );
  }

  const effectiveAmount = current.amountMinor ?? amountMinor ?? null;
  const isSettled = current.status === "PAID" || Boolean(paid && paid.status === "PAID");
  const isPayable = current.status === "ACTIVE" && !isSettled;

  const handlePay = async () => {
    try {
      const result = await pay(code, { method, amountMinor: current.amountMinor == null ? amountMinor : undefined });
      setPaid(result);
      if (result.status === "PAID") onPaid?.(result);
    } catch (e) {
      onError?.(e as Error);
    }
  };

  return (
    <div className={wrapperClass} style={cardStyle}>
      <div style={headerRowStyle}>
        <h3 style={titleStyle}>{title ?? current.title}</h3>
        <PaymentStatusBadge status={current.status} />
      </div>
      <p style={amountStyle}>{effectiveAmount != null ? formatMoney(effectiveAmount, current.currency) : "Enter amount"}</p>

      {isPayable ? (
        <CheckoutButton
          amountMinor={effectiveAmount}
          currency={current.currency}
          loading={paying}
          onClick={() => void handlePay()}
        />
      ) : null}

      {isSettled ? <p style={paidStyle}>Payment received. Thank you!</p> : null}
      {!isPayable && !isSettled ? <p style={stateStyle}>This link is {current.status.toLowerCase()}.</p> : null}
    </div>
  );
}
