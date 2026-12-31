import preview from "../../.storybook/preview";
import { PULL_TO_REFRESH_HOLD, PullToRefresh } from "./pull-to-refresh";

function PullToRefreshStage({ phase }: { phase: "ready" | "refreshing" }) {
  return (
    <main className="mx-auto w-full max-w-[720px] bg-white pt-2 pb-6">
      <PullToRefresh phase={phase} pullHeight={PULL_TO_REFRESH_HOLD} />
    </main>
  );
}

const meta = preview.meta({
  component: PullToRefreshStage,
  title: "PullToRefresh",
});

export default meta;

export const Ready = meta.story({
  args: { phase: "ready" },
});

export const Refreshing = meta.story({
  args: { phase: "refreshing" },
});
