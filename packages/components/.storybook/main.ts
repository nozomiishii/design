import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/react-vite/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/react-vite",
  stories: [
    {
      directory: "./docs",
      files: "**/*.mdx",
    },
    ...baseMain.stories,
  ],
});
