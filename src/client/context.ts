import { createContext } from "react";
import type { QeetPayClient } from "./client.js";

/** React context holding the shared Qeet Pay client. `null` until a provider mounts. */
export const QeetPayContext = createContext<QeetPayClient | null>(null);
