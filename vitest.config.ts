import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/shared\/(.*)$/, replacement: fileURLToPath(new URL("./shared/$1", import.meta.url)) },
      { find: /^@\/(.*)$/, replacement: fileURLToPath(new URL("./apps/paymex-dynamic/src/$1", import.meta.url)) },
    ],
  },
  test: {
    include: ["shared/**/*.test.ts", "apps/*/src/lib/**/*.test.ts"],
    coverage: {
      include: ["shared/lib/**/*.ts", "apps/*/src/lib/**/*.ts"],
      exclude: ["**/*.test.ts"],
    },
  },
});
