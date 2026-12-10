import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
    // RLS integration tests need a live Supabase; they self-skip without env vars.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      // `server-only` is a Next.js build marker, not a runtime package.
      "server-only": path.resolve(__dirname, "tests/stubs/server-only.ts"),
    },
  },
});
