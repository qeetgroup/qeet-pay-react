import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// With `globals: false`, React Testing Library can't auto-register its cleanup,
// so unmount and clear the DOM between tests explicitly.
afterEach(() => {
  cleanup();
});
