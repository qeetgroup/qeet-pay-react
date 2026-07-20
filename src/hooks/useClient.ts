import { useContext } from "react";
import type { QeetPayClient } from "@/client/client.js";
import { QeetPayContext } from "@/client/context.js";

/** Returns the client provided by the nearest `QeetPayProvider`. Throws if none. */
export function useClient(): QeetPayClient {
  const client = useContext(QeetPayContext);
  if (!client) {
    throw new Error("useClient must be used within a <QeetPayProvider>");
  }
  return client;
}

/** Alias for {@link useClient} — returns the shared `QeetPayClient`. */
export function useQeetPay(): QeetPayClient {
  return useClient();
}
