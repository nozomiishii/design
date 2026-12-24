import { defineConfig, node } from "@nozomiishii/config/eslint";

export default defineConfig([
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
