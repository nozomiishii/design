import mascotWaving from "./assets/mascot-waving-cycle.webp";
import { DEFAULT_SPEECH_BUBBLE_COLOR, SpeechBubble } from "./speech-bubble";

export const PULL_TO_REFRESH_THRESHOLD = 64;

export const PULL_TO_REFRESH_HOLD = 68;

export type PullToRefreshPhase = "idle" | "pulling" | "ready" | "refreshing";

const PHASE_COPY: Record<PullToRefreshPhase, { bubbleText: string; statusText?: string }> = {
  idle: { bubbleText: "最新化するよ〜" },
  pulling: { bubbleText: "最新化するよ〜" },
  ready: { bubbleText: "離すと最新化するよ！", statusText: "離すと最新化します" },
  refreshing: { bubbleText: "最新化してるよ…", statusText: "最新化しています" },
};

export interface PullToRefreshProps {
  phase: PullToRefreshPhase;
  pullHeight: number;
}

export function PullToRefresh({ phase, pullHeight }: PullToRefreshProps) {
  const { bubbleText, statusText = "" } = PHASE_COPY[phase];
  const isDragging = phase === "pulling" || phase === "ready";
  const clampedHeight = Math.max(0, pullHeight);
  const progress = Math.min(1, clampedHeight / PULL_TO_REFRESH_THRESHOLD);
  const translateY = ((1 - progress) * 100).toFixed(1);

  return (
    <div
      className={`relative overflow-hidden ${isDragging ? "" : "transition-[height] duration-250 ease-in-out motion-reduce:transition-none"}`}
      style={{ height: clampedHeight }}
    >
      <span className="sr-only" role="status">
        {statusText}
      </span>
      {/* 閉じるときに下へ沈む遷移を見せるため行は常時マウントする。 */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 pt-2 pb-1 ${isDragging ? "" : "transition-transform duration-250 ease-in-out motion-reduce:transition-none"}`}
        style={{
          height: PULL_TO_REFRESH_HOLD,
          transform: `translateY(${translateY}%)`,
        }}
      >
        <span
          className="relative block size-12 shrink-0 overflow-hidden rounded-full"
          style={{ boxShadow: `0 0 0 2px ${DEFAULT_SPEECH_BUBBLE_COLOR}` }}
        >
          <img
            alt=""
            className="size-full object-cover"
            height={48}
            src={mascotWaving}
            width={48}
          />
        </span>
        <SpeechBubble>{bubbleText}</SpeechBubble>
      </div>
    </div>
  );
}
