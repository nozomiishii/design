import { storybookProject } from "@nozomiishii/config/vitest";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";

const BLINK_SETTINGS_PREFIX = "--blink-settings=";
// Playwright は headless 時に同じ --blink-settings スイッチで hover / pointer 設定を付与する。
// Chromium は同名スイッチを後勝ち上書きするため、既定値と結合して 1 本の引数にまとめる。
const PLAYWRIGHT_HEADLESS_BLINK_SETTINGS = [
  "primaryHoverType=2",
  "availableHoverTypes=2",
  "primaryPointerType=4",
  "availablePointerTypes=4",
];

// アニメーション WebP / GIF で VRT の安定判定がタイムアウトするのを防ぐため、
// Chromium の Blink 設定でアニメーション画像を先頭フレーム静止（2 = NoAnimation）にする。
const playwrightWithoutImageAnimation: typeof playwright = (options) => {
  const existingArgs = options?.launchOptions?.args ?? [];
  const otherArgs: string[] = [];
  const blinkSettings = [...PLAYWRIGHT_HEADLESS_BLINK_SETTINGS];

  for (const arg of existingArgs) {
    if (arg.startsWith(BLINK_SETTINGS_PREFIX)) {
      const value = arg.slice(BLINK_SETTINGS_PREFIX.length);

      if (value) {
        blinkSettings.push(value);
      }
    } else {
      otherArgs.push(arg);
    }
  }

  blinkSettings.push("imageAnimationPolicy=2");

  return playwright({
    ...options,
    launchOptions: {
      ...options?.launchOptions,
      args: [...otherArgs, `${BLINK_SETTINGS_PREFIX}${blinkSettings.join(",")}`],
    },
  });
};

export default defineConfig({
  test: {
    projects: [
      mergeConfig(storybookProject({ provider: playwrightWithoutImageAnimation }), {
        plugins: [tailwindcss()],
      }),
    ],
  },
});
