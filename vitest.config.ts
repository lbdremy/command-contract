import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Each test sits beside the code it tests, its helpers in a testing/ folder beside it.
    include: ["src/**/*.test.ts"],
  },
});
