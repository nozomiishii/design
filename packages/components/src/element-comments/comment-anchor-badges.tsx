import { autoUpdate, FloatingPortal, hide, offset, useFloating } from "@floating-ui/react";
import { useCallback } from "react";
import type { CommentAnchorBadge } from "./use-comment-anchors";

const BUBBLE_PATH_D =
  "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z";
const BADGE_OVERLAP_OFFSET_PX = -12;

export interface CommentAnchorBadgesProps {
  badges: readonly CommentAnchorBadge[];
  onSelect: (commentId: number) => void;
}

/**
対象要素の右上に吹き出しバッジを重ねて表示する。ホスト DOM を書き換えず、Floating UI で追従させる。
*/
export function CommentAnchorBadges({ badges, onSelect }: CommentAnchorBadgesProps) {
  if (badges.length === 0) {
    return null;
  }

  return (
    <FloatingPortal preserveTabOrder={false}>
      {badges.map((badge) => (
        <AnchorBadgeButton badge={badge} key={badge.key} onSelect={onSelect} />
      ))}
    </FloatingPortal>
  );
}

function AnchorBadgeButton({
  badge,
  onSelect,
}: {
  badge: CommentAnchorBadge;
  onSelect: (commentId: number) => void;
}) {
  const floating = useFloating({
    elements: { reference: badge.element },
    middleware: [offset(BADGE_OVERLAP_OFFSET_PX), hide()],
    open: true,
    placement: "top-end",
    strategy: "fixed",
    whileElementsMounted: autoUpdate,
  });

  const setFloatingElement = useCallback(
    (node: HTMLButtonElement | null) => {
      floating.refs.setFloating(node);
    },
    [floating.refs],
  );

  const isVisible =
    floating.isPositioned &&
    badge.element.isConnected &&
    !floating.middlewareData.hide?.referenceHidden;

  const ariaLabel = badge.label
    ? `「${badge.label}」のコメント ${String(badge.count)}件`
    : `コメント ${String(badge.count)}件`;

  return (
    <button
      aria-label={ariaLabel}
      className="z-3 m-0 box-border inline-flex size-[22px] cursor-pointer appearance-none items-center justify-center rounded-full border-[1.5px] border-white bg-[#0d99ff] p-0 text-white shadow-[0_1px_4px_rgba(26,23,24,0.28)] after:absolute after:inset-[-11px] after:rounded-full after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d99ff]"
      data-comment-badge=""
      data-comment-ui=""
      onClick={() => {
        onSelect(badge.latestCommentId);
      }}
      ref={setFloatingElement}
      style={{
        ...floating.floatingStyles,
        visibility: isVisible ? "visible" : "hidden",
      }}
      type="button"
    >
      <svg
        aria-hidden="true"
        className="block flex-none"
        fill="currentColor"
        height="12"
        viewBox="0 0 24 24"
        width="12"
      >
        <path d={BUBBLE_PATH_D} />
      </svg>
    </button>
  );
}
