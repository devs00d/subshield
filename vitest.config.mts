import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Next resolves this to an empty module on the server. Tests need the same.
      "server-only": fileURLToPath(
        new URL("./node_modules/server-only/empty.js", import.meta.url)
      ),
    },
  },
  // tsconfig keeps JSX for Next to compile. Tests compile it themselves.
  esbuild: { jsx: "automatic" },
  test: { include: ["src/**/*.test.ts"] },
})
