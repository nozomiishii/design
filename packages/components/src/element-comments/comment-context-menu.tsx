import {
  autoUpdate,
  FloatingFocusManager,
  FloatingOverlay,
  shift,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from "@floating-ui/react";
import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";
import { tv } from "tailwind-variants";
import type { ElementComment } from "./adapter";
import { CommentUnitCard, type ContextMenuAnchor } from "./comment-list-item";

const actionButtonStyles = tv({
  base: "m-0 box-border flex w-full cursor-pointer appearance-none items-center justify-between gap-3 border-none bg-transparent px-4 py-3 text-left text-[15px]/[1.4] aria-disabled:cursor-default aria-disabled:opacity-50",
  variants: {
    resolved: {
      false: "text-[#078244]",
      true: "text-[#1a1718]",
    },
  },
});

export function CommentContextMenu({
  anchor,
  comment,
  error,
  isPending,
  onClose,
  onToggleResolved,
}: {
  anchor: ContextMenuAnchor | null;
  comment: ElementComment;
  error: null | string;
  isPending: boolean;
  onClose: () => void;
  onToggleResolved: () => void;
}) {
  const actionButtonRef = useRef<HTMLButtonElement | null>(null);

  // Floating UI でアンカー基準の配置・画面端クランプ・リサイズ追従・モーダルフォーカス管理をまとめて行う。
  const floating = useFloating({
    middleware: [shift({ crossAxis: true, padding: 16 })],
    onOpenChange(nextOpen) {
      if (!nextOpen) {
        onClose();
      }
    },
    open: true,
    placement: "bottom-end",
    strategy: "fixed",
    whileElementsMounted: autoUpdate,
  });

  const setFloatingElement = useCallback(
    (node: HTMLDivElement | null) => {
      floating.refs.setFloating(node);
    },
    [floating.refs],
  );

  useLayoutEffect(() => {
    if (!anchor) {
      floating.refs.setPositionReference(null);

      return;
    }

    // 押し込んだカードの上端を基準にプレビューとメニューを重ね、画面外へはみ出す分だけ shift で戻す。
    floating.refs.setPositionReference({
      getBoundingClientRect: () => new DOMRect(anchor.left, anchor.top, anchor.width, 0),
    });
  }, [anchor, floating.refs]);

  const dismiss = useDismiss(floating.context);
  const role = useRole(floating.context, { role: "dialog" });
  const { getFloatingProps } = useInteractions([dismiss, role]);

  return (
    <FloatingOverlay
      className="fixed inset-0 z-90 bg-[#55555a]/10 backdrop-blur-[10px] select-none"
      data-comment-context-menu=""
      data-comment-ui=""
      lockScroll
    >
      <FloatingFocusManager
        context={floating.context}
        initialFocus={actionButtonRef}
        modal
        outsideElementsInert
        visuallyHiddenDismiss="メニューを閉じる"
      >
        {anchor ? (
          <div
            aria-label="コメントのメニュー"
            aria-modal="true"
            className="outline-none"
            ref={setFloatingElement}
            style={{
              ...floating.floatingStyles,
              width: `min(${String(anchor.width)}px, calc(100vw - 32px))`,
            }}
            {...getFloatingProps()}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none origin-bottom-right scale-[1.03]"
            >
              <div className="box-border ec-context-pop rounded-[20px] bg-white p-2.5 shadow-[0_18px_44px_rgba(26,23,24,0.38)]">
                <CommentUnitCard comment={comment} isStaticTime />
              </div>
            </div>
            <div className="mt-2 ml-auto w-60 max-w-full ec-context-pop">
              <MenuActionCard
                actionButtonRef={actionButtonRef}
                comment={comment}
                error={error}
                isPending={isPending}
                onToggleResolved={onToggleResolved}
              />
            </div>
          </div>
        ) : (
          <div
            aria-label="コメントのメニュー"
            aria-modal="true"
            className="fixed top-1/2 left-1/2 w-60 ec-context-pop -translate-1/2 outline-none"
            ref={setFloatingElement}
            {...getFloatingProps()}
          >
            <MenuActionCard
              actionButtonRef={actionButtonRef}
              comment={comment}
              error={error}
              isPending={isPending}
              onToggleResolved={onToggleResolved}
            />
          </div>
        )}
      </FloatingFocusManager>
    </FloatingOverlay>
  );
}

function MenuActionCard({
  actionButtonRef,
  comment,
  error,
  isPending,
  onToggleResolved,
}: {
  actionButtonRef: RefObject<HTMLButtonElement | null>;
  comment: ElementComment;
  error: null | string;
  isPending: boolean;
  onToggleResolved: () => void;
}) {
  const label = comment.resolved ? "未解決に戻す" : "解決済み";

  return (
    <>
      <div className="overflow-hidden rounded-[20px] bg-white/70 shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_12px_40px_rgba(26,23,24,0.25)] backdrop-blur-lg">
        <button
          aria-disabled={isPending || undefined}
          aria-label={
            comment.resolved
              ? `コメント「${comment.text}」を未解決に戻す`
              : `コメント「${comment.text}」を解決済みにする`
          }
          className={actionButtonStyles({ resolved: comment.resolved })}
          onClick={() => {
            if (!isPending) {
              onToggleResolved();
            }
          }}
          ref={actionButtonRef}
          type="button"
        >
          <span>{isPending ? "更新中…" : label}</span>
          {comment.resolved ? (
            <svg
              aria-hidden="true"
              className="block flex-none"
              fill="none"
              height="17"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              width="17"
            >
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              className="block flex-none"
              fill="none"
              height="17"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
              width="17"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          )}
        </button>
      </div>
      {error ? (
        <p
          className="mt-2 rounded-[20px] bg-white/70 px-4 py-3 text-[13px]/normal font-bold text-[#c81e30] shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_12px_40px_rgba(26,23,24,0.25)] backdrop-blur-lg"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </>
  );
}
