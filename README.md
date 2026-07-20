# @qeet-pay/react

React hooks and drop-in components for **Qeet Pay** — build a payment-link checkout,
a pay button, and live payment/billing status in the browser.

- **Checkout in a component**: `<PaymentLinkCheckout code="…">` resolves the link,
  shows the amount, and captures the payment on click.
- **Batteries included, unstyled**: headless hooks (`usePaymentLink`, `usePayment`,
  `useCreatePayment`, `useMrr`, `useAnalytics`) plus dependency-free `CheckoutButton`
  / `PaymentStatusBadge` you can drop in or fully restyle.
- **Money-safe**: every amount is integer paise on `*Minor` fields; `formatMoney`
  turns paise into `₹` — never float math on money.
- **Browser-safe auth**: a publishable/checkout key, never a full secret key.
- Tiny — `react` is the only peer dependency; dual **ESM + CJS** with types.

```bash
npm install @qeet-pay/react
# or: bun add @qeet-pay/react — or: pnpm add @qeet-pay/react
```

Requires React 18 or 19.

## Quick start

Wrap the part of your app that takes payments, then drop in the checkout:

```tsx
import { QeetPayProvider, PaymentLinkCheckout } from "@qeet-pay/react";

function Checkout({ code }: { code: string }) {
  return (
    <QeetPayProvider
      config={{
        publishableKey: "qp_test_pk_123", // browser-safe checkout key
        // baseUrl defaults to http://localhost:4201 (local dev)
      }}
    >
      <PaymentLinkCheckout code={code} method="UPI" onPaid={(link) => console.log("paid", link.paymentId)} />
    </QeetPayProvider>
  );
}
```

Or build your own flow with the hooks:

```tsx
import { useCreatePayment, CheckoutButton, PaymentStatusBadge } from "@qeet-pay/react";

function BuyButton() {
  const { createPayment, payment, loading, error } = useCreatePayment();
  return (
    <>
      <CheckoutButton
        amountMinor={236000} // ₹2,360.00 in paise
        currency="INR"
        loading={loading}
        onClick={() => void createPayment({ amountMinor: 236000, currency: "INR", method: "UPI" })}
      />
      {error ? <p role="alert">{error.message}</p> : null}
      {payment ? <PaymentStatusBadge status={payment.status} /> : null}
    </>
  );
}
```

## Provider

```tsx
<QeetPayProvider
  config={{
    publishableKey: "qp_test_pk_123",   // browser-safe checkout key (preferred)
    // apiKey: "qp_live_…",             // full secret key — server-adjacent tooling only
    // merchantId: "mrc_123",           // dev only — sent as X-Merchant-Id
    baseUrl: "http://localhost:4201",   // default; production https://pay.api.qeet.in
    getToken: () => session.payKey,     // or resolve a key dynamically per request
  }}
>
  {children}
</QeetPayProvider>
```

You can also pass a pre-built `client={new QeetPayClient(config)}`.

## Hooks

- **`usePaymentLink(code)`** → `{ link, loading, error, refetch }`. Resolves a link by
  its share code.
- **`usePayPaymentLink()`** → `{ pay, link, loading, error, reset }`. Mutation — pays a
  link by code (captures a real payment). Powers `<PaymentLinkCheckout>`.
- **`usePayment(id)`** → `{ payment, loading, error, refetch }`. Reads one payment
  (poll `refetch` for a status change).
- **`useCreatePayment()`** → `{ createPayment, payment, loading, error, reset }`.
  Mutation — creates + authorizes a payment.
- **`useMrr({ from, to })`** → `{ rows, loading, error, refetch }`. The MRR movement
  waterfall.
- **`useAnalytics()`** → `{ arr, loading, error, refetch }`. Current MRR + ARR snapshot.
- **`useClient()` / `useQeetPay()`** → the underlying `QeetPayClient` (payments, links,
  GST invoices, refunds, `tpv`/`successRate`/`cashFlowForecast`, …).

## Components

- **`<PaymentLinkCheckout code method? amountMinor? onPaid? onError? title? />`** — a
  self-contained checkout card: resolves the link, shows title + amount + status, and
  a branded pay button that captures the payment.
- **`<CheckoutButton amountMinor? currency? loading? label? onClick? />`** — a
  Qeet-orange pay button; with `amountMinor` the label reads "Pay ₹…".
- **`<PaymentStatusBadge status />`** — a colored status pill (green = settled,
  blue = in-flight, red = failed) for any Qeet Pay status.

The built-in components ship with light inline styles and `qp-*` class hooks
(`qp-checkout`, `qp-checkout-button`, `qp-status`) — restyle via those classes. They
intentionally have **no `@qeetrix/ui` dependency**; the richer, design-system-styled
checkout used inside the Qeet Pay console lives there.

## Money

Every amount from the API is **integer minor units** (paise for INR), on `*Minor`
fields. Use `formatMoney(minor, currency?)` to display (`236000` → `"₹2,360.00"`) and
`toMinor("2360.50")` to parse a rupee string into paise. Never do float math on money.

## Errors

Client calls reject with `ApiError` parsed from the RFC-7807 (`problem+json`) body —
`status`, `title`, `detail`, a validation `errors` map, and `requestId` — with
predicates (`isBadRequest`, `isUnauthorized`, `isForbidden`, `isNotFound`,
`isConflict`, `isValidation`, `isRateLimited`); hooks surface it as `error`.

## Versioning

Semantic Versioning. Pre-1.0, minor releases may include breaking changes — pin a
version and read [CHANGELOG.md](CHANGELOG.md).

## Documentation and support

- **Guides & tutorials** — [docs.qeet.in/pay](https://docs.qeet.in/pay)
- **Full REST API reference** — [apis.qeet.in](https://apis.qeet.in)
- **Issues & questions** — [github.com/qeetgroup/qeet-pay-react/issues](https://github.com/qeetgroup/qeet-pay-react/issues)

## License

MIT — see [LICENSE](LICENSE).
