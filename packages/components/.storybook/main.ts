import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/react-vite/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/react-vite",
  stories: [
    {
      directory: "../src",
      files: "**/*.mdx",
    },
    ...baseMain.stories,
  ],
});
