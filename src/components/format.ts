/**
 * Money helpers. **Every amount from the Qeet Pay API is integer minor units**
 * (paise for INR); never do float math on money — format only.
 */

/** Formats integer minor units as a localized currency amount, e.g. `236000` → `"₹2,360.00"`. */
export function formatMoney(minor: number | null | undefined, currency = "INR", locale = "en-IN"): string {
  const value = (minor ?? 0) / 100;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    // Unknown currency code → fall back to a plain grouped number with the code.
    return `${currency} ${value.toLocaleString(locale, { maximumFractionDigits: 2 })}`;
  }
}

/** Parses a decimal-major string (e.g. `"2360.50"`) into integer minor units. Returns `null` when not parseable. */
export function toMinor(major: string): number | null {
  const n = Number(major);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
