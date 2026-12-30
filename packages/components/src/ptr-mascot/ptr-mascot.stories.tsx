import preview from "../../.storybook/preview";
import { PTR_HOLD, PtrMascot } from "./ptr-mascot";

// 確定状態だけをストーリーにする: 引っ張り途中 (pulling) は行が半分
// 切れて見えるため対象外で、離せる状態 (ready) と更新中 (refreshing)
// の2状態のみ。マスコット画像はコンポーネントが同梱素材を直接
// import するため、ストーリーでも本物のマスコットが表示される。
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
