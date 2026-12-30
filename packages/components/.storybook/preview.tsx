import { basePreview } from "@nozomiishii/config/storybook/preview";
import { definePreview } from "@storybook/react-vite";
import "../src/styles.css";

export default definePreview({
  ...basePreview,
});
