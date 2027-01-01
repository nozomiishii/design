import { PULL_TO_REFRESH_HOLD, PullToRefresh } from ".";
import preview from "../../.storybook/preview";
import { PULL_TO_REFRESH_MASCOT_IMAGE } from "./mascot";

const STATIC_SAMPLE_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#FFF3C4"/><circle cx="17" cy="21" r="2.5" fill="#1A1718"/><circle cx="31" cy="21" r="2.5" fill="#1A1718"/><path d="M17 30c2 3.5 12 3.5 14 0" fill="none" stroke="#1A1718" stroke-width="2.5" stroke-linecap="round"/></svg>',
)}`;

const IMAGE_OPTIONS = {
  mascot: PULL_TO_REFRESH_MASCOT_IMAGE,
  sample: STATIC_SAMPLE_IMAGE,
} as const;

type ImageOption = keyof typeof IMAGE_OPTIONS;

function PullToRefreshStage({
  image,
  phase,
}: {
  image: ImageOption;
  phase: "ready" | "refreshing";
}) {
  return (
    <main className="mx-auto w-full max-w-[720px] bg-background pt-2 pb-6">
      <PullToRefresh
        imageSrc={IMAGE_OPTIONS[image]}
        phase={phase}
        pullHeight={PULL_TO_REFRESH_HOLD}
      />
    </main>
  );
}

const meta = preview.meta({
  args: {
    image: "sample",
  },
  argTypes: {
    image: {
      control: {
        labels: {
          mascot: "Mascot (animated)",
          sample: "Sample (static)",
        },
        type: "select",
      },
      options: ["sample", "mascot"],
    },
  },
  component: PullToRefreshStage,
  title: "Components/PullToRefresh",
});

export default meta;

export const Ready = meta.story({
  args: { phase: "ready" },
});

export const Refreshing = meta.story({
  args: { phase: "refreshing" },
});

// アニメーション WebP は VRT の安定判定で静止しないため、Storybook 上での確認専用にする。
export const MascotSample = meta.story({
  args: {
    image: "mascot",
    phase: "refreshing",
  },
  tags: ["!test"],
});
