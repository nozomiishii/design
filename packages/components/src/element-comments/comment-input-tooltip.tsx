import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CommentSendShader, PillShaderBorder } from "./shaders/input-shaders";
import { useTooltipPosition } from "./use-tooltip-position";

export type CommentSendState = "idle" | "sending" | "sent";

const LINE_HEIGHT_PX = 24;
const VERTICAL_PADDING_PX = 24;
const BORDER_HEIGHT_PX = 4;
const MAX_LINES = 5;
const MAX_TEXTAREA_HEIGHT_PX = LINE_HEIGHT_PX * MAX_LINES + VERTICAL_PADDING_PX + BORDER_HEIGHT_PX;
const MULTILINE_RADIUS_PX = 24;
const SEND_ACTIVE_COLOR = "#0D99FF";
const SEND_INACTIVE_COLOR = "#B6B6B8";

export interface CommentInputTooltipProps {
  error: null | string;
  isClosing: boolean;
  isReducedMotion: boolean;
  onChange: (value: string) => void;
  onOutOfView: () => void;
  onSend: () => void;
  popKey: number;
  selectedElement: HTMLElement | null;
  sendState: CommentSendState;
  value: string;
}

export function CommentInputTooltip({
  error,
  isClosing,
  isReducedMotion,
  onChange,
  onOutOfView,
  onSend,
  popKey,
  selectedElement,
  sendState,
  value,
}: CommentInputTooltipProps) {
  const [isMultiline, setIsMultiline] = useState(false);
  const [isTipFocused, setIsTipFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const popWrapRef = useRef<HTMLDivElement | null>(null);

  const isOpen = selectedElement !== null;
  const isPending = sendState === "sending";
  const isSent = sendState === "sent";
  const isVivid = Boolean(value.trim()) || isSent;
  const isInteractive = isOpen && !isClosing;

  const { floatingStyles, isAbove, isPositioned, isSpacerActive, keyboardEstimate, setFloating } =
    useTooltipPosition({
      isClosing,
      isReducedMotion,
      isTipFocused,
      onOutOfView,
      selectedElement,
    });

  let sendAriaLabel = "コメントを送信する";

  if (isSent) {
    sendAriaLabel = "コメントを送信しました";
  } else if (isPending) {
    sendAriaLabel = "コメントを送信中";
  }

  // 選択対象が切り替わった・閉じたときにフォーカスを外して下書き入力状態をリセットする
  useEffect(() => {
    if (document.activeElement === textareaRef.current) {
      textareaRef.current?.blur();
    }
  }, [isClosing, popKey, selectedElement]);

  // DOM をリマウントせず（WebGL コンテキストを再利用したまま）ポップアニメーションを再起動する
  useEffect(() => {
    if (popKey === 0 || isReducedMotion) {
      return;
    }

    const wrapper = popWrapRef.current;

    if (!wrapper || typeof wrapper.animate !== "function") {
      return;
    }

    const animation = wrapper.animate(
      [
        { opacity: 0, transform: "scale(0.7)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      {
        duration: 380,
        easing: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
    );

    return () => {
      animation.cancel();
    };
  }, [isReducedMotion, popKey]);

  useLayoutEffect(() => {
    const element = textareaRef.current;

    if (!element) {
      return;
    }

    const isNextMultiline = isMultilineAfterResize(element);
    queueMicrotask(() => {
      setIsMultiline(isNextMultiline);
    });
  }, [popKey, value]);

  const originClass = isAbove ? "origin-bottom" : "origin-top";

  return (
    <>
      {isSpacerActive ? <div aria-hidden="true" style={{ height: keyboardEstimate }} /> : null}

      <div
        aria-hidden={!isOpen}
        className={`z-75 box-border w-[clamp(240px,calc(100vw-24px),430px)] max-w-[calc(100vw-16px)] transition-opacity duration-180 ease-out motion-reduce:transition-none ${originClass}`}
        data-comment-ui=""
        inert={!isInteractive}
        ref={setFloating}
        style={{
          ...floatingStyles,
          opacity: isOpen && isPositioned && !isClosing ? 1 : 0,
          pointerEvents: isInteractive ? "auto" : "none",
          visibility: isOpen ? "visible" : "hidden",
        }}
      >
        <div
          className={`relative transition-transform duration-180 ease-out motion-reduce:transition-none ${originClass} ${isClosing ? "scale-[0.82]" : "scale-100"}`}
          ref={popWrapRef}
        >
          <div className="relative">
            <textarea
              aria-label="この要素へのコメントを書く"
              className={`block w-full resize-none overflow-y-auto border-2 border-transparent bg-white py-3 pr-12 pl-4 font-[inherit] text-[15px]/6 text-[#1a1718] outline-none ${isMultiline ? "rounded-3xl" : "rounded-full"}`}
              onBlur={() => {
                setIsTipFocused(false);
              }}
              onChange={(event) => {
                const nextValue = event.target.value;
                setIsMultiline(isMultilineAfterResize(event.target));
                onChange(nextValue);
              }}
              onFocus={() => {
                setIsTipFocused(true);
              }}
              placeholder="この要素へのコメントを書く"
              readOnly={isPending || isSent}
              ref={textareaRef}
              rows={1}
              tabIndex={isInteractive ? 0 : -1}
              value={value}
            />
            <PillShaderBorder
              animated={!isReducedMotion}
              isMultiline={isMultiline}
              radiusPx={isMultiline ? MULTILINE_RADIUS_PX : -1}
            />
            <button
              aria-label={sendAriaLabel}
              className={`absolute right-2 flex size-9 items-center justify-center overflow-hidden rounded-full text-white transition-[background-color,opacity] ${isMultiline ? "bottom-2" : "top-1/2 -translate-y-1/2"}`}
              disabled={isPending || isSent}
              onClick={onSend}
              style={{
                backgroundColor: isVivid ? SEND_ACTIVE_COLOR : SEND_INACTIVE_COLOR,
                opacity: isPending ? 0.5 : 1,
              }}
              tabIndex={isInteractive ? 0 : -1}
              type="button"
            >
              <CommentSendShader animated={!isReducedMotion} isPale={!isVivid} />
              {isSent ? (
                <svg
                  aria-hidden="true"
                  className="relative"
                  fill="none"
                  height="18"
                  viewBox="0 0 24 24"
                  width="18"
                >
                  <path
                    d="M4.5 12.5l5 5L19.5 7"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.5"
                  />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  className="relative"
                  fill="none"
                  height="18"
                  viewBox="0 0 24 24"
                  width="18"
                >
                  <path
                    d="M12 20V4M5 11l7-7 7 7"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.5"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
        {error ? (
          <p className="mt-2.5 px-1 text-[12px]/[1.6] text-[#c81e1e]" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </>
  );
}

function isMultilineAfterResize(element: HTMLTextAreaElement): boolean {
  element.style.height = "auto";
  const fullHeight = element.scrollHeight;
  element.style.height = `${String(Math.min(fullHeight + BORDER_HEIGHT_PX, MAX_TEXTAREA_HEIGHT_PX))}px`;

  return fullHeight > LINE_HEIGHT_PX + VERTICAL_PADDING_PX;
}
