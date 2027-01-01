import { tv } from "tailwind-variants";
import { SpeechBubble } from "./speech-bubble";

export const PULL_TO_REFRESH_THRESHOLD = 64;

export const PULL_TO_REFRESH_HOLD = 68;

export type PullToRefreshPhase = "idle" | "pulling" | "ready" | "refreshing";

const PHASE_COPY: Record<PullToRefreshPhase, { bubbleText: string; statusText?: string }> = {
  idle: { bubbleText: "最新化するよ〜" },
  pulling: { bubbleText: "最新化するよ〜" },
  ready: { bubbleText: "離すと最新化するよ！", statusText: "離すと最新化します" },
  refreshing: { bubbleText: "最新化してるよ…", statusText: "最新化しています" },
};

const pullToRefresh = tv({
  slots: {
    avatar: "relative block size-12 shrink-0 overflow-hidden rounded-full ring-2 ring-text",
    root: "relative overflow-hidden",
    row: "absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 pt-2 pb-1",
  },
  variants: {
    dragging: {
      false: {
        root: "transition-[height] duration-250 ease-in-out motion-reduce:transition-none",
        row: "transition-transform duration-250 ease-in-out motion-reduce:transition-none",
      },
      true: {},
    },
  },
});

export interface PullToRefreshProps {
  imageSrc: string;
  phase: PullToRefreshPhase;
  pullHeight: number;
}

export function PullToRefresh({ imageSrc, phase, pullHeight }: PullToRefreshProps) {
  const { bubbleText, statusText = "" } = PHASE_COPY[phase];
  const isDragging = phase === "pulling" || phase === "ready";
  const clampedHeight = Math.max(0, pullHeight);
  const progress = Math.min(1, clampedHeight / PULL_TO_REFRESH_THRESHOLD);
  const translateY = ((1 - progress) * 100).toFixed(1);
  const styles = pullToRefresh({ dragging: isDragging });

  return (
    <div className={styles.root()} style={{ height: clampedHeight }}>
      <span className="sr-only" role="status">
        {statusText}
      </span>
      {/* 閉じるときに下へ沈む遷移を見せるため行は常時マウントする。 */}
      <div
        aria-hidden="true"
        className={styles.row()}
        style={{
          height: PULL_TO_REFRESH_HOLD,
          transform: `translateY(${translateY}%)`,
        }}
      >
        <span className={styles.avatar()}>
          <img alt="" className="size-full object-cover" height={48} src={imageSrc} width={48} />
        </span>
        <SpeechBubble>{bubbleText}</SpeechBubble>
      </div>
    </div>
  );
}
