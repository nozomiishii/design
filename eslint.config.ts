import { defineConfig, node } from "@nozomiishii/config/eslint";

export default defineConfig([
  {
    ignores: ["packages/components/**"],
    name: "design/components-package",
  },

  ...node(),

  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: [
            ".remarkrc.js",
            "commitlint.config.ts",
            "eslint.config.ts",
            "oxfmt.config.ts",
          ],
        },
      },
    },
    name: "design/allowDefaultProject",
  },
]);
