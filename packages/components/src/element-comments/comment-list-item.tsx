import { Fragment, type KeyboardEvent, type PointerEvent, useEffect, useRef } from "react";
import { tv } from "tailwind-variants";
import type { ElementComment } from "./adapter";
import { clearWindowSelection, triggerLightHaptic } from "./browser-utils";
import { dateKeyOf, formatDateDivider, formatTimeOnly } from "./date-format";
import { ReplicaPreview } from "./replica-preview";

const LONG_PRESS_MS = 500;
const LONG_PRESS_MOVE_TOLERANCE_PX = 10;

export interface ContextMenuAnchor {
  height: number;
  left: number;
  top: number;
  width: number;
}

export interface ContextMenuRequest {
  anchor: ContextMenuAnchor | null;
  comment: ElementComment;
}

const timestampStyles = tv({
  base: "pb-[9px] text-[12px]/[1.4] whitespace-nowrap tabular-nums",
  variants: {
    staticColor: {
      false: "ec-comment-muted",
      true: "text-[#6e6a65]",
    },
  },
});

export function CommentUnitCard({
  comment,
  isStaticTime = false,
}: {
  comment: ElementComment;
  isStaticTime?: boolean;
}) {
  return (
    <>
      <div aria-hidden="true">
        <ReplicaPreview html={comment.replica} />
      </div>
      <div className="mt-[5px] flex items-end justify-end gap-2">
        {isStaticTime ? (
          <span className={timestampStyles({ staticColor: true })}>
            {formatTimeOnly(comment.createdAt)}
          </span>
        ) : (
          <time className={timestampStyles({ staticColor: false })} dateTime={comment.createdAt}>
            {formatTimeOnly(comment.createdAt)}
          </time>
        )}
        <div className="box-border w-fit max-w-[78%] rounded-[16px_6px_16px_16px] bg-[#f5f5f3] px-4 py-2.5 text-left text-[14px]/[1.65] wrap-anywhere whitespace-pre-wrap text-[#1a1718]">
          {comment.text}
        </div>
      </div>
    </>
  );
}

export function DateDividedCommentList({
  comments,
  focusCommentId,
  onItemLongPress,
  onItemSelect,
}: {
  comments: ElementComment[];
  focusCommentId: null | number;
  onItemLongPress: (request: ContextMenuRequest) => void;
  onItemSelect: (comment: ElementComment) => void;
}) {
  return (
    <>
      {comments.map((comment, index) => {
        const previous = comments[index - 1];
        const shouldShowDivider =
          !previous || dateKeyOf(comment.createdAt) !== dateKeyOf(previous.createdAt);

        return (
          <Fragment key={comment.id}>
            {shouldShowDivider ? (
              <div className="mt-[22px] mb-3.5 text-center text-[13.5px]/normal font-medium ec-comment-muted first:mt-2">
                {formatDateDivider(comment.createdAt)}
              </div>
            ) : null}
            <div data-comment-anchor={comment.id}>
              <CommentListItem
                comment={comment}
                isHighlighted={comment.id === focusCommentId}
                onLongPress={onItemLongPress}
                onSelect={() => {
                  onItemSelect(comment);
                }}
              />
            </div>
          </Fragment>
        );
      })}
    </>
  );
}

function CommentListItem({
  comment,
  isHighlighted,
  onLongPress,
  onSelect,
}: {
  comment: ElementComment;
  isHighlighted: boolean;
  onLongPress: (request: ContextMenuRequest) => void;
  onSelect: () => void;
}) {
  const itemRef = useRef<HTMLDivElement | null>(null);
  const pressTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null);
  const pressOriginRef = useRef<null | { x: number; y: number }>(null);
  const shouldSuppressClickRef = useRef(false);

  const clearPressTimer = () => {
    if (!pressTimerRef.current) {
      return;
    }

    clearTimeout(pressTimerRef.current);
    pressTimerRef.current = null;
  };

  useEffect(() => {
    const element = itemRef.current;

    if (!element) {
      return;
    }

    const preventSelect = (event: Event) => {
      event.preventDefault();
    };

    element.addEventListener("selectstart", preventSelect);

    return () => {
      element.removeEventListener("selectstart", preventSelect);
      clearPressTimer();
    };
  }, []);

  const triggerLongPress = () => {
    clearWindowSelection();
    triggerLightHaptic();

    const rect = itemRef.current?.getBoundingClientRect();
    onLongPress({
      anchor: rect
        ? { height: rect.height, left: rect.left, top: rect.top, width: rect.width }
        : null,
      comment,
    });
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }

    shouldSuppressClickRef.current = false;
    pressOriginRef.current = { x: event.clientX, y: event.clientY };
    clearPressTimer();
    pressTimerRef.current = setTimeout(() => {
      pressTimerRef.current = null;
      shouldSuppressClickRef.current = true;
      triggerLongPress();
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const origin = pressOriginRef.current;

    if (!origin) {
      return;
    }

    if (
      Math.abs(event.clientX - origin.x) > LONG_PRESS_MOVE_TOLERANCE_PX ||
      Math.abs(event.clientY - origin.y) > LONG_PRESS_MOVE_TOLERANCE_PX
    ) {
      clearPressTimer();
    }
  };

  const handleClick = () => {
    if (shouldSuppressClickRef.current) {
      shouldSuppressClickRef.current = false;

      return;
    }

    onSelect();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    } else if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      triggerLongPress();
    }
  };

  return (
    <div
      className="cursor-pointer p-0 select-none"
      data-comment-item=""
      data-focused={isHighlighted ? "true" : undefined}
      onClick={handleClick}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
      onKeyDown={handleKeyDown}
      onPointerCancel={clearPressTimer}
      onPointerDown={handlePointerDown}
      onPointerLeave={clearPressTimer}
      onPointerMove={handlePointerMove}
      onPointerUp={clearPressTimer}
      ref={itemRef}
      role="button"
      tabIndex={0}
    >
      <CommentUnitCard comment={comment} />
    </div>
  );
}
