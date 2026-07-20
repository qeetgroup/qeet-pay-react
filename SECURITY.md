# Security Policy

## Reporting a vulnerability

Report security issues privately to **security@qeet.in**. Do not open a public
GitHub issue for vulnerabilities. We aim to acknowledge reports within two business
days.

## Handling API keys in the browser

- This SDK runs in the **browser**. Prefer a **publishable/checkout key**
  (`publishableKey`) scoped to the checkout surface, or mint a short-lived key from
  your backend and feed it via `getToken`.
- **Never embed a full secret key (`qp_live_…`) in shipped browser code.** It grants
  merchant-wide access — creating payouts, reading the ledger, listing every link.
  Only pass a secret key in trusted, server-adjacent tooling (an internal dashboard
  behind your own auth).
- The key is sent as the `X-Api-Key` header. Avoid logging full request URLs and
  headers on surfaces where a key could leak.
- `getPaymentLinkByCode` (and `usePaymentLink`) currently resolve a link via the
  merchant's link **list**, which needs a key that can list links. A public
  get-by-code endpoint is planned; until then, treat that path as merchant-side.

## Supported versions

Pre-1.0: the latest minor release receives security fixes. Pin a version and watch
releases.
