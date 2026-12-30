import {
  base,
  betterTailwindcss,
  defineConfig,
  GLOB_SRC,
  jsxA11yX,
  n,
  prettier,
  react,
  reactHooks,
  reactRefresh,
  storybook,
} from "@nozomiishii/config/eslint";
import globals from "globals";

export default defineConfig([
  ...base({ typescript: { tsconfigRootDir: import.meta.dirname } }),

  {
    files: [GLOB_SRC],
    languageOptions: {
      globals: globals.node,
    },
    name: "components/globals/node",
  },

  n(),

  {
    files: [GLOB_SRC],
    languageOptions: {
      globals: globals.browser,
    },
    name: "components/globals/browser",
  },

  react(),
  reactHooks(),
  reactRefresh("vite"),
  jsxA11yX(),
  betterTailwindcss({
    cwd: import.meta.dirname,
    entryPoint: `${import.meta.dirname}/src/styles.css`,
  }),
  storybook(),
  prettier(),

  // HapticSwitch のラベルは aria-hidden の隠し要素で、プログラムから
  // 切り替えるためだけに置く。利用者が読むテキストは意図的に持たせず、
  // 正本どおりラベルで input を包む構造にするため、accessible text の
  // 要求だけをこのファイルに限って無効化する。
  {
    files: ["src/ptr-mascot/haptic-switch.tsx"],
    name: "components/ptr-mascot/haptic-switch",
    rules: {
      "jsx-a11y-x/label-has-associated-control": "off",
    },
  },
]);
