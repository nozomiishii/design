import preview from "../../.storybook/preview";
import { PTR_HOLD, PtrMascot } from "./ptr-mascot";

function PtrMascotStage({ phase }: { phase: "ready" | "refreshing" }) {
  return (
    <main className="mx-auto w-full max-w-[720px] bg-white px-0 pt-2 pb-6">
      <PtrMascot phase={phase} pullHeight={PTR_HOLD} />
    </main>
  );
}

const meta = preview.meta({
  component: PtrMascotStage,
  title: "PtrMascot",
});

export default meta;

export const Ready = meta.story({
  args: { phase: "ready" },
});

export const Refreshing = meta.story({
  args: { phase: "refreshing" },
});
