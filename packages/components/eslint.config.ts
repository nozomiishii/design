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
]);
