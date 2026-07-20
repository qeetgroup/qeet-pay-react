# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) (pre-1.0: minor
versions may include breaking changes).

## [Unreleased]

## [0.1.0]

Initial release. React hooks and components for Qeet Pay checkout and analytics.

### Added

- `QeetPayProvider` + `QeetPayClient` — a browser client for the Qeet Pay REST API
  (payment links, payments, GST invoices, analytics), authenticated with a merchant
  API key (`X-Api-Key`) or publishable/checkout key.
- Hooks: `useClient`/`useQeetPay`, `usePaymentLink`, `usePayPaymentLink`,
  `usePayment`, `useCreatePayment`, `useMrr`, `useAnalytics` — simple
  fetch-and-state with a `{ data, loading, error, refetch }` shape (mutations expose
  `{ mutate, data, loading, error, reset }`).
- Components: `PaymentLinkCheckout` (resolve a link by code → branded pay button →
  capture), `CheckoutButton` (Qeet-orange pay button), `PaymentStatusBadge`,
  plus the `formatMoney` (paise → ₹) helper — dependency free, with `qp-*` class hooks.
- Types: the wire types for every endpoint (`PaymentLink`, `Payment`, `Refund`,
  `GstInvoice`, `MrrWaterfallRow`, `ArrView`, …) and `ApiError` parsing RFC-7807
  problem bodies with `is*` predicates and a field-level `errors` map.
- Dual ESM + CJS build with a rolled-up type declaration; `react` as a peer dependency.
