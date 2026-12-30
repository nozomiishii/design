import { defineConfig } from "@terrazzo/cli";
import css from "@terrazzo/plugin-css";
import tailwind from "@terrazzo/plugin-tailwind";

const templatePath = new URL("tailwind.template.css", import.meta.url).pathname;

export default defineConfig({
  // Terrazzo は CSS / Tailwind テーマ生成に専念させ、tz build 時の内蔵 lint を無効にする
  lint: {
    build: {
      enabled: false,
    },
  },
  // ルート .gitignore が dist を無視するため、コミットする生成物は generated に出す
  outDir: "./generated",
  plugins: [
    css({
      filename: "tokens.css",
      permutations: [
        {
          input: { theme: "light" },
          prepare: (contents) => `:root {\n${contents}\n}`,
        },
        {
          exclude: ["fontFamily.**", "fontSize.**", "fontWeight.**", "lineHeight.**"],
          input: { theme: "dark" },
          prepare: (contents) => `[data-theme='dark'] {\n${contents}\n}`,
        },
      ],
    }),
    tailwind({
      filename: "tailwind-theme.css",
      template: templatePath,
      theme: {
        color: ["color.**"],
        font: ["fontFamily.**"],
        "font-weight": ["fontWeight.**"],
        leading: ["lineHeight.**"],
        text: ["fontSize.**"],
      },
    }),
  ],
  tokens: ["./tokens.resolver.json"],
});
