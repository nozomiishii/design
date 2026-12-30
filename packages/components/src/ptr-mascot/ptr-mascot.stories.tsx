import preview from "../../.storybook/preview";
import { PTR_HOLD, PtrMascot } from "./ptr-mascot";
import sampleMascot from "./sample-mascot.svg";

// ストーリー用のサンプル画像。本物のマスコット画像はパッケージに
// 含めず、利用側が mascotImageSrc で渡すため、ここでは形を確認する
// ためのプレースホルダーを使う。
//
// 確定状態だけをストーリーにする: 引っ張り途中 (pulling) は行が半分
// 切れて見えるため対象外で、離せる状態 (ready) と更新中 (refreshing)
// の2状態のみ。
function PtrMascotStage({ phase }: { phase: "ready" | "refreshing" }) {
  return (
    <main className="mx-auto w-full max-w-[720px] bg-white px-0 pt-2 pb-6">
      <PtrMascot mascotImageSrc={sampleMascot} phase={phase} pullHeight={PTR_HOLD} />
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
