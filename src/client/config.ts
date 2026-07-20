/**
 * Configures the browser Qeet Pay client. It talks to the Qeet Pay backend
 * (default local dev `http://localhost:4201`), scoped to a single merchant by the
 * API key it presents.
 *
 * Authenticate with a **publishable/checkout key** for anything that runs in the
 * browser — a checkout page paying a payment link, reading public status. A full
 * secret key (`qp_live_…`) grants tenant-wide access and should stay on your
 * server; only pass one here in trusted, server-adjacent tooling (dashboards,
 * admin). The key is sent as the `X-Api-Key` header the backend expects.
 */
export interface QeetPayClientConfig {
  /** A merchant API key (`qp_live_…` / `qp_test_…`), sent as `X-Api-Key`. */
  apiKey?: string;
  /** A publishable/checkout key — a browser-safe alias for `apiKey`. Prefer this in the browser. */
  publishableKey?: string;
  /** Dev-only merchant id, sent as `X-Merchant-Id` (the backend's `dev`/`test` profiles accept it). */
  merchantId?: string;
  /** Backend base URL. Default `http://localhost:4201`; production is `https://pay.api.qeet.in`. */
  baseUrl?: string;
  /** Dynamic key source, resolved before each request (overrides `apiKey`/`publishableKey`). */
  getToken?: () => string | undefined | Promise<string | undefined>;
  /** Override the fetch implementation (mainly for tests). */
  fetch?: typeof fetch;
}
