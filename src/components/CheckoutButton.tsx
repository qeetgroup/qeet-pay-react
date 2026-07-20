import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { formatMoney } from "./format.js";
import { LockIcon } from "./icons.js";

export interface CheckoutButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Amount in integer minor units (paise). When set, the default label becomes e.g. "Pay ₹2,360.00". */
  amountMinor?: number | null;
  /** ISO currency code for the amount. Default "INR". */
  currency?: string;
  /** Show an in-progress spinner and disable the button. */
  loading?: boolean;
  /** Lead label. Default "Pay". */
  label?: ReactNode;
  /** Fully override the button content (label + amount are ignored). */
  children?: ReactNode;
  /** Appended to the built-in class name for external styling. */
  className?: string;
}

const BRAND = "#F26D0E"; // Qeet orange — Qeetrix token OD-DS-03.

const buttonStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  width: "100%",
  padding: "12px 20px",
  border: "none",
  borderRadius: "10px",
  background: BRAND,
  color: "#fff",
  fontSize: "15px",
  fontWeight: 600,
  lineHeight: 1.2,
  cursor: "pointer",
};

const disabledStyle: CSSProperties = { ...buttonStyle, opacity: 0.6, cursor: "not-allowed" };

const spinnerStyle: CSSProperties = {
  width: "14px",
  height: "14px",
  border: "2px solid rgba(255,255,255,0.5)",
  borderTopColor: "#fff",
  borderRadius: "9999px",
  animation: "qp-spin 0.7s linear infinite",
};

/**
 * A branded pay button (Qeet orange). Headless in behavior — it renders and reports
 * clicks via `onClick`; wire it to a pay call yourself, or use `<PaymentLinkCheckout>`
 * which drives one for you. When `amountMinor` is given, the default label reads
 * "Pay ₹…".
 */
export function CheckoutButton({
  amountMinor,
  currency = "INR",
  loading = false,
  label = "Pay",
  children,
  className,
  disabled,
  style,
  type = "button",
  ...rest
}: CheckoutButtonProps) {
  const isDisabled = disabled || loading;
  const content =
    children ??
    (amountMinor != null ? (
      <>
        {label} {formatMoney(amountMinor, currency)}
      </>
    ) : (
      label
    ));

  return (
    <button
      type={type}
      className={["qp-checkout-button", className].filter(Boolean).join(" ")}
      style={{ ...(isDisabled ? disabledStyle : buttonStyle), ...style }}
      disabled={isDisabled}
      {...rest}
    >
      {/* Keyframes are inlined so the spinner works without a stylesheet. */}
      <style>{"@keyframes qp-spin{to{transform:rotate(360deg)}}"}</style>
      {loading ? <span aria-hidden="true" style={spinnerStyle} /> : <LockIcon />}
      <span>{content}</span>
    </button>
  );
}
