import { useMemo, type ReactNode } from "react";
import { QeetPayClient } from "./client.js";
import type { QeetPayClientConfig } from "./config.js";
import { QeetPayContext } from "./context.js";

export interface QeetPayProviderProps {
  /** Client config (used to build a client if `client` is not supplied). */
  config?: QeetPayClientConfig;
  /** A pre-built client (takes precedence over `config`). */
  client?: QeetPayClient;
  children: ReactNode;
}

/**
 * Provides a `QeetPayClient` to the hooks and components below it. Pass either a
 * `client` or a `config`. Wrap your app (or just the checkout/dashboard subtree)
 * once.
 */
export function QeetPayProvider({ config, client, children }: QeetPayProviderProps) {
  const value = useMemo(() => client ?? new QeetPayClient(config as QeetPayClientConfig), [client, config]);
  return <QeetPayContext.Provider value={value}>{children}</QeetPayContext.Provider>;
}
