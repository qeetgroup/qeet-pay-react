import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

const entry = fileURLToPath(new URL("src/index.ts", import.meta.url));

export default defineConfig({
  plugins: [react(), dts({ include: ["src"], rollupTypes: true })],
  resolve: {
    alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("./src/", import.meta.url)) }],
  },
  build: {
    lib: {
      entry,
      name: "QeetPayReact",
      fileName: (format) => `qeet-pay-react.${format === "es" ? "js" : "cjs"}`,
      formats: ["es", "cjs"],
    },
    rollupOptions: {
      external: ["react", "react-dom", "react/jsx-runtime"],
    },
    sourcemap: true,
  },
});
