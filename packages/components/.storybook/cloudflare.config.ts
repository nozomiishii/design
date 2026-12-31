// @see https://developers.cloudflare.com/cf/projects/cloudflare-config/
import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    compatibilityDate: "2026-12-17",
    name: "design-storybook",
    // workers.dev の本番 URL とプレビュー URL は infra の Cloudflare Access で自動保護される
    previewUrls: true,
    workersDev: true,
  },
});
