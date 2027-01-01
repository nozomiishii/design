import { storybookProject } from "@nozomiishii/config/vitest";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import glsl from "vite-plugin-glsl";
import { defineConfig, mergeConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      mergeConfig(storybookProject({ provider: playwright }), {
        plugins: [tailwindcss(), glsl()],
      }),
    ],
  },
});
