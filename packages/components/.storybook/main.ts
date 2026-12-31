import { baseMain } from "@nozomiishii/config/storybook/main";
import { defineMain } from "@storybook/react-vite/node";

export default defineMain({
  ...baseMain,
  framework: "@storybook/react-vite",
  storySorts: [
    {
      method: "alphabetical",
      order: ["Foundations", "Components", "*"],
    },
  ],
});
