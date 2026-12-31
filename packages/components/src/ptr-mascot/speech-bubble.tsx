import type { ReactNode } from "react";

export const DEFAULT_SPEECH_BUBBLE_COLOR = "#1A1718";

export interface SpeechBubbleProps {
  children: ReactNode;
  className?: string;
  color?: string;
  shadow?: number;
  tail?: "left" | "top";
}

const TAIL_CLASSES = {
  left: "top-1/2 left-[-7px] size-3 -translate-y-1/2 border-b-2 border-l-2",
  top: "top-[-8px] right-[17px] size-3.5 border-t-2 border-l-2",
} as const;

export function SpeechBubble({
  children,
  className,
  color = DEFAULT_SPEECH_BUBBLE_COLOR,
  shadow = 3,
  tail = "left",
}: SpeechBubbleProps) {
  const rootClassName = [
    "relative inline-block rounded-lg border-2 bg-white px-3 py-1.5 text-[13px] font-black",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      className={rootClassName}
      style={{
        borderColor: color,
        boxShadow: `${String(shadow)}px ${String(shadow)}px 0 ${color}`,
        color,
      }}
    >
      <span
        aria-hidden="true"
        className={`absolute rotate-45 bg-white ${TAIL_CLASSES[tail]}`}
        style={{ borderColor: color }}
      />
      {children}
    </span>
  );
}
