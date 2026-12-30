import type { ReactNode } from "react";

// 吹き出しの共通部品。白地 + 2px の枠 + 同じ色のハードシャドウ
// (ぼかしなしのオフセット影) + 45度回した正方形のしっぽ、という形を
// 共有し、色としっぽの向き、面の大きさ (className) だけが使い手ごとに
// 変わる。配置はこの部品の責務ではない: 位置固定は持たず、どこに置くかは
// 使い手が決める。
export function SpeechBubble({
  children,
  className = "",
  color = "#1A1718",
  shadow = 3,
  tail = "left",
}: {
  children: ReactNode;
  /**
  面の大きさ (角丸・余白・文字サイズ) の上書き。
  */
  className?: string;
  /**
  枠・影・しっぽの色。
  */
  color?: string;
  /**
  ハードシャドウのオフセット量 (px)。
  */
  shadow?: number;
  /**
  しっぽの向き: left = 左中央、top = 右上。
  */
  tail?: "left" | "top";
}) {
  return (
    <span
      className={`relative rounded-lg border-2 bg-white px-3 py-1.5 text-[13px] font-black ${className}`}
      style={{
        borderColor: color,
        boxShadow: `${String(shadow)}px ${String(shadow)}px 0 ${color}`,
      }}
    >
      {tail === "left" ? (
        <span
          aria-hidden
          className="absolute top-1/2 left-[-7px] size-3 -translate-y-1/2 rotate-45 border-b-2 border-l-2 bg-white"
          style={{ borderColor: color }}
        />
      ) : (
        <span
          aria-hidden
          className="absolute top-[-8px] right-[17px] size-3.5 rotate-45 border-t-2 border-l-2 bg-white"
          style={{ borderColor: color }}
        />
      )}
      {children}
    </span>
  );
}
