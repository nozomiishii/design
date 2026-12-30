import { SpeechBubble } from "./speech-bubble";

// プルトゥリフレッシュのしきい値と、離したあとの保持高さ。
export const PTR_THRESHOLD = 64;

export const PTR_HOLD = 68;

export type PtrPhase = "idle" | "pulling" | "ready" | "refreshing";

// プルトゥリフレッシュのマスコット表示。手を振っているアニメーション
// 画像を円形に切り抜く。キャラ自体の動きは画像素材が担い、CSS で画像
// 全体を揺らすことはしない。
//
// マスコット画像はこのパッケージに含めない。利用側が用意した画像の
// URL を `mascotImageSrc` prop で渡す。素材の背景は透過を前提とし、
// 円の背景色は付けず、透過のままページの背景の上に直接置く。
//
// 出方は「ひょっこり」: マスコット行はコンテナの下端に固定高さ
// (PTR_HOLD) で控え、引っ張る量 (しきい値 PTR_THRESHOLD までの進捗) に
// 連動して下からせり上がってくる。進捗 0 では行全体がコンテナの下に
// 隠れ、しきい値到達で全体が出てくる。離して更新が始まったら出たまま
// 手を振り、終わって高さが戻ると下へ沈んで隠れる。引っ張り中は高さ・
// せり上がりとも指に追従させるためトランジションを切り、離したあと
// だけ滑らかに動かす。
//
// 引っ張り判定は操作側の責務で、この部品は pullHeight / phase を
// 受けて表示だけを担う。配置もこの部品の責務ではない: 位置固定は
// 持たず、各ページの先頭に置くかどうかは利用側が決める。
//
// 枠色 (丸枠・吹き出し枠) は中立色であるフレーム色 #1A1718 で固定する。
export function PtrMascot({
  mascotImageSrc,
  phase,
  pullHeight,
}: {
  /**
  手を振るマスコット画像の URL。背景透過の画像を渡す。
  */
  mascotImageSrc: string;
  phase: PtrPhase;
  pullHeight: number;
}) {
  let ariaLabel: string | undefined;
  let bubbleText = "最新化するよ〜";

  if (phase === "refreshing") {
    ariaLabel = "最新化しています";
    bubbleText = "最新化してるよ…";
  } else if (phase === "ready") {
    ariaLabel = "離すと最新化します";
    bubbleText = "離すと最新化するよ！";
  }

  return (
    <div
      aria-label={ariaLabel}
      aria-live="polite"
      className="relative overflow-hidden"
      style={{
        height: `${String(pullHeight)}px`,
        transition: phase === "pulling" || phase === "ready" ? "none" : "height 0.25s ease",
      }}
    >
      {/* 行は常時マウントする (高さ 0・進捗 0 では overflow と
          translateY で完全に見えない)。閉じるときに即座にアンマウント
          すると沈む動きが見えなくなるため。 */}
      <div
        className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 pt-2 pb-1"
        style={{
          height: `${String(PTR_HOLD)}px`,
          transform: `translateY(${((1 - Math.min(1, pullHeight / PTR_THRESHOLD)) * 100).toFixed(1)}%)`,
          transition: phase === "pulling" || phase === "ready" ? "none" : "transform 0.25s ease",
        }}
      >
        <span
          className="relative block size-12 shrink-0 overflow-hidden rounded-full ring-2"
          style={{ ["--tw-ring-color" as string]: "#1A1718" }}
        >
          <img
            alt=""
            className="size-full object-cover"
            height={48}
            src={mascotImageSrc}
            width={48}
          />
        </span>
        <SpeechBubble>{bubbleText}</SpeechBubble>
      </div>
    </div>
  );
}
