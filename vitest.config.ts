import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./apps/paymex-dynamic/src", import.meta.url)) },
  },
  test: {
    include: ["shared/**/*.test.ts", "apps/paymex-dynamic/src/lib/**/*.test.ts"],
    coverage: {
      include: ["shared/lib/**/*.ts", "apps/paymex-dynamic/src/lib/**/*.ts"],
      exclude: ["**/*.test.ts"],
    },
  },
});
