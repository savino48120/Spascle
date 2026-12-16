import { defineConfig } from "vitest/config";

/** Database integration tests against the local Supabase stack (`npm run db:start` first). */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["supabase/tests/**/*.db.test.ts"],
    testTimeout: 20_000,
    fileParallelism: false,
  },
});
