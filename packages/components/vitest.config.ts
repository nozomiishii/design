import { storybookProject } from "@nozomiishii/config/vitest";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";

export default defineConfig({
  test: {
    // 土台 PR 単体ではまだ .stories.tsx が無いため、0 件通過を許可する（最初のコンポーネント PR が入ったら外せる）
    passWithNoTests: true,
    projects: [
      mergeConfig(storybookProject({ provider: playwright }), {
        plugins: [tailwindcss()],
      }),
    ],
  },
});
