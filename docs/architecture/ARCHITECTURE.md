# Architecture

The Qeet Pay React SDK is a small, browser-side layer over the Qeet Pay REST API for
checkout and read-only dashboards. `react` is a peer dependency; there are no runtime
dependencies.

## Shape

```
<QeetPayProvider>  →  QeetPayClient (fetch, X-Api-Key auth, RFC-7807 errors)
   ├── hooks:      useClient/useQeetPay · usePaymentLink · usePayPaymentLink ·
   │               usePayment · useCreatePayment · useMrr · useAnalytics
   └── components: PaymentLinkCheckout · CheckoutButton · PaymentStatusBadge
                   (built on the hooks; formatMoney for money)
```

`QeetPayProvider` builds (or accepts) a `QeetPayClient` and shares it via context.
Hooks read the client with `useClient()`; the components are thin wrappers over the
hooks.

## The API contract

The client is scoped to one merchant by the API key it presents (`X-Api-Key`, or a
dev `X-Merchant-Id`) and targets the backend (`http://localhost:4201` locally). The
endpoints it wraps:

- **Payment links** — `POST /v1/payment-links`, `GET /v1/payment-links`,
  `GET /v1/payment-links/{linkId}`, `POST /v1/payment-links/{code}/pay`,
  `POST /v1/payment-links/{linkId}/cancel`.
- **Payments** — `POST /v1/payments`, `GET /v1/payments/{id}`,
  `POST /v1/payments/{id}/capture`, `POST /v1/payments/{id}/refund`,
  `GET /v1/payments/{id}/refunds`.
- **GST invoices** — `POST /v1/gst/invoices`, `GET /v1/gst/invoices/{id}`,
  `POST /v1/gst/invoices/{id}/pay`.
- **Analytics** — `GET /v1/analytics/{tpv,mrr,arr,success-rate,cash-flow-forecast}`.

## Design decisions

- **Money is integer minor units (paise).** Every amount crosses the wire on a
  `*Minor` field and is only ever divided for display, in `formatMoney`. No float
  math on money — matching the backend, where `amount_minor` is a `BIGINT` and the
  ledger uses `BigDecimal`.
- **Simple fetch-and-state, no query cache.** Query hooks own local
  `{ data, loading, error }` and expose `refetch`; mutation hooks add `reset`. There
  is no TanStack Query dependency — the SDK stays tiny and unopinionated. Bring your
  own cache if you need one.
- **Idempotent money moves.** `capturePayment` / `refundPayment` / `payGstInvoice`
  forward an optional `Idempotency-Key` header, so a retried POST is safely replayed
  by the backend rather than double-charging.
- **Link-by-code via list.** The backend has no public get-by-code route yet, so
  `getPaymentLinkByCode` (and `usePaymentLink`) resolve a link from the merchant's
  link list. Documented as a merchant-side path until a public endpoint ships.
- **RFC-7807 errors.** Failures reject with `ApiError` parsed from the
  `application/problem+json` body — `title` / `detail` / `status`, the validation
  `errors` map, and the `X-Request-Id` — with `is*` predicates for branching.
- **Dependency-free components.** `PaymentLinkCheckout` / `CheckoutButton` /
  `PaymentStatusBadge` use light inline styles, the Qeet-orange brand color
  (`#F26D0E`, Qeetrix token `OD-DS-03`) and `qp-*` class hooks — no `@qeetrix/ui`, so
  the package installs cleanly for external teams. The design-system-styled checkout
  lives in the Qeet Pay console.
- **Path alias.** Source uses `@/*` → `src/*` (resolved by Vite/esbuild at build time
  and inlined; it never appears in `dist`).
