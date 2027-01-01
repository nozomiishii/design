import { motion, MotionConfig, type Transition, useReducedMotion } from "motion/react";
import {
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ElementComment } from "./adapter";
import { IridescentSurface } from "../shaders";
import { type ContextMenuRequest, DateDividedCommentList } from "./comment-list-item";

const LONG_PRESS_EXPAND_MS = 216;
const TAP_MAX_DURATION_MS = 500;
const TAP_MAX_DISTANCE_PX = 12;
const EXPAND_CLICK_GUARD_MS = 400;
const SCROLL_TO_FOCUS_DELAY_MS = 60;

const GEOMETRY = {
  expRadius: 47.9,
  expSideInset: 13.83,
  expTop: 13.83,
  idlePadX: 16,
  listMaxH: 288,
  maxH: 480,
  minH: 84,
  padBottom: 18.35,
  padTop: 18.18,
  pillGap: 6,
  pillH: 36.85,
  pillPadX: 16,
  pillTop: 13.91,
  sensorW: 94.85,
} as const;

// SwiftUI の Spring(response, dampingFraction) を Motion の stiffness / damping へ変換する。
function springFrom(response: number, dampingFraction: number, delay = 0): Transition {
  const omega = (2 * Math.PI) / response;

  return {
    damping: 2 * dampingFraction * omega,
    delay,
    mass: 1,
    stiffness: omega * omega,
    type: "spring",
  };
}

const MOTION_PRESETS = {
  collapse: {
    body: springFrom(0.453, 0.928),
    cmpBlur: 8.3,
    cmpOpacity: springFrom(0.5, 1, 0.36),
    corner: springFrom(0.449, 0.94, 0.01),
    expBlur: 7.75,
    expOpacity: springFrom(0.22, 1, 0.017),
    shape: springFrom(0.479, 0.894),
  },
  expand: {
    body: springFrom(0.497, 0.825),
    cmpBlur: 9.5,
    cmpOpacity: springFrom(0.24, 1, 0.01),
    corner: springFrom(0.448, 0.87, 0.018),
    expBlur: 17,
    expOpacity: springFrom(0.3, 1, 0.07),
    shape: springFrom(0.517, 0.824),
  },
  pressExpand: {
    body: springFrom(0.388, 0.791),
    cmpBlur: 10.5,
    cmpOpacity: springFrom(0.28, 1, 0.026),
    corner: springFrom(0.32, 0.831, 0.019),
    expBlur: 12,
    expOpacity: springFrom(0.36, 1, 0.056),
    shape: springFrom(0.387, 0.792),
  },
  resize: {
    body: springFrom(0.5, 0.82),
    cmpBlur: 8.3,
    cmpOpacity: springFrom(0.3, 1),
    corner: springFrom(0.5, 0.82),
    expBlur: 7.75,
    expOpacity: springFrom(0.3, 1),
    shape: springFrom(0.5, 0.82),
  },
} as const;

const INSTANT_TRANSITION: Transition = { duration: 0 };

export interface CommentIslandProps {
  comments: ElementComment[];
  focusCommentId: null | number;
  isOpen: boolean;
  isReducedMotion?: boolean | undefined;
  onExpandedChange: (isOpen: boolean) => void;
  onItemJump: (comment: ElementComment) => void;
  onItemLongPress: (request: ContextMenuRequest) => void;
}

interface IslandGeometry {
  expH: number;
  expW: number;
  pillW: number;
}

export function CommentIsland({
  comments,
  focusCommentId,
  isOpen,
  isReducedMotion = false,
  onExpandedChange,
  onItemJump,
  onItemLongPress,
}: CommentIslandProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const expPanelRef = useRef<HTMLDivElement | null>(null);
  const leadRef = useRef<HTMLSpanElement | null>(null);
  const trailRef = useRef<HTMLSpanElement | null>(null);
  const idleRef = useRef<HTMLSpanElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const listContentRef = useRef<HTMLDivElement | null>(null);

  const panelId = useId();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const isReduced = isReducedMotion || prefersReducedMotion;

  const hasComments = comments.length > 0;
  const isExpanded = hasComments && isOpen;

  const [initialExpanded] = useState(isExpanded);
  const [hasUserTransitioned, setHasUserTransitioned] = useState(false);
  const [geometry, setGeometry] = useState<IslandGeometry | null>(null);
  const [expandKind, setExpandKind] = useState<"expand" | "pressExpand" | "resize">("expand");
  const expandAtRef = useRef(0);
  const prevExpandedRef = useRef(isExpanded);
  const shouldSuppressButtonClickRef = useRef(false);
  const pendingFocusRef = useRef<"panel" | "trigger" | null>(null);

  const pressRef = useRef<null | {
    at: number;
    hasLongFired: boolean;
    startedOnButton: boolean;
    timer: null | ReturnType<typeof setTimeout>;
    x: number;
    y: number;
  }>(null);

  const clearPressState = useCallback(() => {
    if (pressRef.current?.timer) {
      clearTimeout(pressRef.current.timer);
    }

    pressRef.current = null;
  }, []);

  useEffect(() => clearPressState, [clearPressState]);

  // 展開中や 0 件になった瞬間に未発火の長押しタイマーを取り消す。
  useEffect(() => {
    if (isExpanded || !hasComments) {
      clearPressState();
    }
  }, [clearPressState, hasComments, isExpanded]);

  // 最後のコメントが消えたときに親の isOpen も閉じた状態へ揃える。
  useEffect(() => {
    if (!hasComments && isOpen) {
      onExpandedChange(false);
    }
  }, [hasComments, isOpen, onExpandedChange]);

  const measureGeometry = useCallback(() => {
    const expW = computeExpandedWidth();

    let pillW: number;

    if (hasComments) {
      const leadWidth = leadRef.current?.offsetWidth ?? 0;
      const trailWidth = trailRef.current?.offsetWidth ?? 0;
      pillW = Math.max(
        GEOMETRY.sensorW,
        leadWidth + GEOMETRY.pillGap + trailWidth + 2 * GEOMETRY.pillPadX,
      );
    } else {
      const idleEl = idleRef.current;
      const idleWidth = idleEl ? Math.max(idleEl.offsetWidth, idleEl.scrollWidth) : 0;
      pillW = Math.max(GEOMETRY.sensorW, idleWidth + 2 * GEOMETRY.idlePadX);
    }

    const contentHeight =
      listContentRef.current?.scrollHeight ?? listRef.current?.scrollHeight ?? 0;
    const listHeight = Math.min(contentHeight, GEOMETRY.listMaxH);
    const expH = Math.min(
      GEOMETRY.maxH,
      Math.max(GEOMETRY.minH, GEOMETRY.padTop + listHeight + GEOMETRY.padBottom),
    );

    setGeometry((previous) =>
      previous &&
      Math.abs(previous.expW - expW) <= 0.5 &&
      Math.abs(previous.expH - expH) <= 0.5 &&
      Math.abs(previous.pillW - pillW) <= 0.5
        ? previous
        : { expH, expW, pillW },
    );
  }, [hasComments]);

  const commentSignature = comments.map((comment) => comment.id).join(",");

  useLayoutEffect(() => {
    measureGeometry();
  }, [commentSignature, focusCommentId, measureGeometry]);

  useEffect(() => {
    const onResize = () => {
      setHasUserTransitioned(true);
      setExpandKind("resize");
      measureGeometry();
    };

    addEventListener("resize", onResize);
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            measureGeometry();
          });

    if (resizeObserver && listContentRef.current) {
      resizeObserver.observe(listContentRef.current);
    }

    return () => {
      removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
    };
  }, [measureGeometry]);

  // 親からの isOpen 変更に合わせて展開時刻とキーボードフォーカス移動を同期する。
  useEffect(() => {
    if (prevExpandedRef.current === isExpanded) {
      return;
    }

    prevExpandedRef.current = isExpanded;

    if (isExpanded) {
      expandAtRef.current = Date.now();
    }

    const focusTarget = pendingFocusRef.current;
    pendingFocusRef.current = null;

    if (isExpanded && focusTarget === "panel") {
      expPanelRef.current?.focus();
    } else if (!isExpanded && focusTarget === "trigger") {
      triggerButtonRef.current?.focus();
    }
  }, [isExpanded]);

  // バッジタップで指定されたコメントまで一覧内をスクロールする。
  useEffect(() => {
    if (!isExpanded || focusCommentId === null) {
      return;
    }

    let rafId = 0;
    const scrollTimer = setTimeout(() => {
      rafId = requestAnimationFrame(() => {
        const container = listRef.current;
        const targetNode = container?.querySelector<HTMLElement>(
          `[data-comment-anchor="${CSS.escape(String(focusCommentId))}"]`,
        );

        if (!container || !targetNode) {
          return;
        }

        const containerRect = container.getBoundingClientRect();
        const nodeRect = targetNode.getBoundingClientRect();
        const scrollTop =
          container.scrollTop +
          (nodeRect.top - containerRect.top) -
          (container.clientHeight - nodeRect.height) / 2;

        container.scrollTo({
          behavior: isReduced ? "auto" : "smooth",
          top: Math.max(0, scrollTop),
        });
      });
    }, SCROLL_TO_FOCUS_DELAY_MS);

    return () => {
      clearTimeout(scrollTimer);

      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [focusCommentId, isExpanded, isReduced]);

  const requestCollapse = useCallback(
    (shouldReturnFocus = false) => {
      setHasUserTransitioned(true);
      setExpandKind("expand");

      if (shouldReturnFocus) {
        pendingFocusRef.current = "trigger";
      }

      onExpandedChange(false);
    },
    [onExpandedChange],
  );

  // 展開中の外側タップ・Escape キーで閉じる。
  useEffect(() => {
    if (!isExpanded) {
      return;
    }

    const onPointerDown = (event: globalThis.PointerEvent) => {
      const root = rootRef.current;
      const target = event.target;

      if (!root || !(target instanceof Element) || root.contains(target)) {
        return;
      }

      if (target.closest("[data-comment-context-menu]")) {
        return;
      }

      requestCollapse(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      if (document.querySelector("[data-comment-context-menu]")) {
        return;
      }

      event.preventDefault();
      requestCollapse(true);
    };

    document.addEventListener("pointerdown", onPointerDown, { capture: true });
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isExpanded, requestCollapse]);

  const requestExpand = (kind: "expand" | "pressExpand", shouldFocusPanel = false) => {
    if (isExpanded || !hasComments) {
      return;
    }

    setHasUserTransitioned(true);
    setExpandKind(kind);
    expandAtRef.current = Date.now();

    if (shouldFocusPanel) {
      pendingFocusRef.current = "panel";
    }

    onExpandedChange(true);
  };

  const handleRootPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (isExpanded || !hasComments || event.button !== 0) {
      return;
    }

    clearPressState();
    shouldSuppressButtonClickRef.current = false;
    const isStartedOnButton =
      event.target instanceof Element && Boolean(event.target.closest("button"));

    const record = {
      at: Date.now(),
      hasLongFired: false,
      startedOnButton: isStartedOnButton,
      timer: null as null | ReturnType<typeof setTimeout>,
      x: event.clientX,
      y: event.clientY,
    };

    record.timer = setTimeout(() => {
      record.hasLongFired = true;
      shouldSuppressButtonClickRef.current = true;
      requestExpand("pressExpand");
    }, LONG_PRESS_EXPAND_MS);

    pressRef.current = record;
  };

  const handleRootPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const record = pressRef.current;

    if (!record) {
      return;
    }

    if (!(Math.hypot(event.clientX - record.x, event.clientY - record.y) >= TAP_MAX_DISTANCE_PX)) {
      return;
    }

    shouldSuppressButtonClickRef.current = true;
    clearPressState();
  };

  const handleRootPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const record = pressRef.current;
    clearPressState();

    if (isExpanded || !record || record.hasLongFired) {
      return;
    }

    const elapsed = Date.now() - record.at;
    const distance = Math.hypot(event.clientX - record.x, event.clientY - record.y);

    if (elapsed >= TAP_MAX_DURATION_MS || distance >= TAP_MAX_DISTANCE_PX) {
      shouldSuppressButtonClickRef.current = true;

      return;
    }

    // ボタン上のクリックは button の onClick へ任せ、二重発火を防ぐ。
    if (!record.startedOnButton) {
      requestExpand("expand");
    }
  };

  const handleItemSelect = (comment: ElementComment) => {
    if (Date.now() - expandAtRef.current < EXPAND_CLICK_GUARD_MS) {
      return;
    }

    onItemJump(comment);
  };

  const resolvedGeometry: IslandGeometry = geometry ?? {
    expH: GEOMETRY.minH,
    expW: computeExpandedWidth(),
    pillW: GEOMETRY.sensorW,
  };
  const preset = isExpanded ? MOTION_PRESETS[expandKind] : MOTION_PRESETS.collapse;
  const hasStateChanged = hasUserTransitioned || isExpanded !== initialExpanded;
  const isInstant = isReduced || !geometry || !hasStateChanged;
  const targetWidth = isExpanded ? resolvedGeometry.expW : resolvedGeometry.pillW;
  const targetHeight = isExpanded ? resolvedGeometry.expH : GEOMETRY.pillH;
  const targetRadius = Math.min(
    isExpanded ? GEOMETRY.expRadius : GEOMETRY.pillH / 2,
    targetHeight / 2,
    targetWidth / 2,
  );
  const targetTop = isExpanded ? GEOMETRY.expTop : GEOMETRY.pillTop;

  const shapeTransition = isInstant ? INSTANT_TRANSITION : preset.shape;
  const bodyTransition = isInstant ? INSTANT_TRANSITION : preset.body;
  const cornerTransition = isInstant ? INSTANT_TRANSITION : preset.corner;
  const cmpTransition = isInstant ? INSTANT_TRANSITION : preset.cmpOpacity;
  const expTransition = isInstant ? INSTANT_TRANSITION : preset.expOpacity;

  return (
    <MotionConfig reducedMotion={isReduced ? "always" : "user"}>
      <motion.div
        animate={{ height: targetHeight, width: targetWidth, x: "-50%", y: targetTop }}
        aria-label="コメント一覧"
        className="fixed top-[env(safe-area-inset-top,0px)] left-1/2 z-50 [-webkit-tap-highlight-color:transparent]"
        data-comment-island=""
        data-comment-ui=""
        data-presentation={isExpanded ? "expanded" : "compact"}
        initial={false}
        onPointerCancel={clearPressState}
        onPointerDown={handleRootPointerDown}
        onPointerLeave={clearPressState}
        onPointerMove={handleRootPointerMove}
        onPointerUp={handleRootPointerUp}
        ref={rootRef}
        role="region"
        transition={{
          height: bodyTransition,
          width: shapeTransition,
          x: INSTANT_TRANSITION,
          y: bodyTransition,
        }}
      >
        <motion.div
          animate={{ borderRadius: targetRadius }}
          className="absolute inset-0 overflow-hidden bg-white"
          initial={false}
          transition={cornerTransition}
        >
          {/* 展開後サイズで固定し、アニメーション中に WebGL canvas がリサイズされて黒転するのを防ぐ */}
          <div aria-hidden="true" className="absolute inset-0">
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2"
              style={{ height: resolvedGeometry.expH, width: resolvedGeometry.expW }}
            >
              <IridescentSurface animated={!isReduced} />
            </div>
            <motion.div
              animate={{
                borderRadius: Math.max(0, targetRadius - 6),
                opacity: isExpanded ? 1 : 0,
              }}
              className="absolute inset-1.5 bg-white"
              initial={false}
              transition={{ borderRadius: cornerTransition, opacity: expTransition }}
            />
          </div>

          <motion.div
            animate={
              isExpanded
                ? {
                    filter: isReduced ? "blur(0px)" : `blur(${String(preset.cmpBlur)}px)`,
                    opacity: 0,
                    transitionEnd: { visibility: "hidden" },
                  }
                : { filter: "blur(0px)", opacity: 1, visibility: "visible" }
            }
            className="absolute inset-0 box-border flex items-center justify-center gap-1.5 px-4 text-white"
            inert={isExpanded}
            initial={false}
            style={{ pointerEvents: isExpanded ? "none" : "auto" }}
            transition={cmpTransition}
          >
            {hasComments ? (
              <button
                aria-controls={panelId}
                aria-expanded={isExpanded}
                className="flex cursor-pointer appearance-none items-center justify-center gap-1.5 border-none bg-transparent p-0 text-inherit"
                onClick={(event) => {
                  if (shouldSuppressButtonClickRef.current) {
                    shouldSuppressButtonClickRef.current = false;

                    return;
                  }

                  requestExpand("expand", event.detail === 0);
                }}
                ref={triggerButtonRef}
                type="button"
              >
                <span className="text-[15px]/[1.25] font-semibold whitespace-nowrap" ref={leadRef}>
                  コメント
                </span>
                <span
                  className="text-[13px]/[1.25] font-medium whitespace-nowrap text-white/85"
                  ref={trailRef}
                >
                  {comments.length}件
                </span>
              </button>
            ) : (
              <span className="text-[15px]/[1.25] font-semibold whitespace-nowrap" ref={idleRef}>
                コメントモード
              </span>
            )}
          </motion.div>

          {/* 展開パネルは常に展開後幅でレイアウトし、開閉途中の折り返し変化と高さ再計算を防ぐ */}
          <motion.div
            animate={
              isExpanded
                ? { filter: "blur(0px)", opacity: 1, scale: 1, visibility: "visible", x: "-50%" }
                : {
                    filter: isReduced ? "blur(0px)" : `blur(${String(preset.expBlur)}px)`,
                    opacity: 0,
                    scale: isReduced ? 1 : 0.9,
                    transitionEnd: { visibility: "hidden" },
                    x: "-50%",
                  }
            }
            className="absolute inset-y-0 left-1/2 box-border origin-top px-[18.5px] pt-[18.18px] pb-[18.35px] outline-none"
            id={panelId}
            inert={!isExpanded}
            initial={false}
            ref={expPanelRef}
            style={{
              pointerEvents: isExpanded ? "auto" : "none",
              width: resolvedGeometry.expW,
            }}
            tabIndex={-1}
            transition={{ ...expTransition, x: INSTANT_TRANSITION }}
          >
            <div className="flex h-full flex-col">
              <div
                className="box-border max-h-[288px] overflow-x-hidden overflow-y-auto overscroll-contain px-0.5 pt-0.5 pb-1.5 text-[#1a1718] [-webkit-overflow-scrolling:touch]"
                ref={listRef}
              >
                <div ref={listContentRef}>
                  <DateDividedCommentList
                    comments={comments}
                    focusCommentId={focusCommentId}
                    onItemLongPress={onItemLongPress}
                    onItemSelect={handleItemSelect}
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </MotionConfig>
  );
}

function computeExpandedWidth(): number {
  const viewportWidth = typeof innerWidth === "number" ? innerWidth : 390;

  return Math.max(GEOMETRY.sensorW, viewportWidth - 2 * GEOMETRY.expSideInset);
}
