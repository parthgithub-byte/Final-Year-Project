import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // tests never call the real LLM and never touch the Atlas database
    env: { USE_FAKE_LLM: "true", EMBEDDINGS: "hash", JWT_SECRET: "test-secret", NODE_ENV: "test" },
    // API tests share one in-memory MongoDB, so run files one after another
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 120000,
  },
});
