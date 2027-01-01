import { type RefObject, useEffect, useRef } from "react";
import { isAnchorableElement, isCommentUiElement } from "./dom-anchor";

const TAP_LAND_WINDOW_MS = 120;
const TAP_MAX_DURATION_MS = 300;
const TAP_DRIFT_MAX_PX = 12;
const TAP_SPREAD_MAX_PX = 32;
const CLICK_SUPPRESS_MS = 600;

export interface UseCommentGesturesOptions {
  hasContextMenu: boolean;
  hasSelectedElement: boolean;
  isListOpen: boolean;
  isModeActive: boolean;
  mainRef: RefObject<HTMLElement | null>;
  onClearTarget: () => void;
  onPickTarget: (element: HTMLElement) => void;
  onToggleMode: () => void;
  suppressClickUntilRef: RefObject<number>;
}

interface TouchGeometry {
  cx: number;
  cy: number;
  spread: number;
}

export function useCommentGestures({
  hasContextMenu,
  hasSelectedElement,
  isListOpen,
  isModeActive,
  mainRef,
  onClearTarget,
  onPickTarget,
  onToggleMode,
  suppressClickUntilRef,
}: UseCommentGesturesOptions): void {
  const stateRef = useRef({
    hasContextMenu,
    hasSelectedElement,
    isListOpen,
    isModeActive,
    onClearTarget,
    onPickTarget,
    onToggleMode,
  });

  useEffect(() => {
    stateRef.current = {
      hasContextMenu,
      hasSelectedElement,
      isListOpen,
      isModeActive,
      onClearTarget,
      onPickTarget,
      onToggleMode,
    };
  }, [
    hasContextMenu,
    hasSelectedElement,
    isListOpen,
    isModeActive,
    onClearTarget,
    onPickTarget,
    onToggleMode,
  ]);

  // 3本指タップでコメントモードを切り替える
  useEffect(() => {
    const main = mainRef.current;

    if (!main) {
      return;
    }

    let tapTimer: null | ReturnType<typeof setTimeout> = null;
    let tapFirstAt: null | number = null;
    let tapStartGeometry: null | TouchGeometry = null;
    let hasSeenThreeFingers = false;
    let isTapCancelled = false;

    const clearTapTimer = () => {
      if (!tapTimer) {
        return;
      }

      clearTimeout(tapTimer);
      tapTimer = null;
    };

    const resetTap = () => {
      clearTapTimer();
      tapFirstAt = null;
      tapStartGeometry = null;
      hasSeenThreeFingers = false;
      isTapCancelled = false;
    };

    const onTouchStart = (event: TouchEvent) => {
      if (stateRef.current.isListOpen) {
        isTapCancelled = true;

        return;
      }

      const now = Date.now();
      const count = event.touches.length;

      if (count > 3) {
        isTapCancelled = true;

        return;
      }

      if (tapFirstAt === null) {
        clearTapTimer();
        tapFirstAt = now;
        tapStartGeometry = null;
        hasSeenThreeFingers = false;
        isTapCancelled = false;
        tapTimer = setTimeout(() => {
          tapTimer = null;
          isTapCancelled = true;
        }, TAP_MAX_DURATION_MS);
      }

      if (count === 1) {
        return;
      }

      const elapsed = now - tapFirstAt;

      if (count === 2) {
        if (elapsed > TAP_LAND_WINDOW_MS) {
          isTapCancelled = true;
        }

        return;
      }

      if (isTapCancelled || elapsed > TAP_LAND_WINDOW_MS) {
        isTapCancelled = true;

        return;
      }

      // iOS の編集バー割り込みを防ぐため 3 本目着地時点で編集中の入力を確定解除する。
      blurActiveEditable();
      hasSeenThreeFingers = true;
      tapStartGeometry = measureTouchGeometry(event.touches);
    };

    const onTouchMove = (event: TouchEvent) => {
      if (
        !hasSeenThreeFingers ||
        isTapCancelled ||
        !tapStartGeometry ||
        event.touches.length !== 3
      ) {
        return;
      }

      const current = measureTouchGeometry(event.touches);
      const drift = Math.hypot(current.cx - tapStartGeometry.cx, current.cy - tapStartGeometry.cy);
      const spreadDiff = Math.abs(current.spread - tapStartGeometry.spread);

      if (drift >= TAP_DRIFT_MAX_PX || spreadDiff >= TAP_SPREAD_MAX_PX) {
        isTapCancelled = true;
      }
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length > 0) {
        return;
      }

      const duration = tapFirstAt === null ? Infinity : Date.now() - tapFirstAt;
      const shouldFire = hasSeenThreeFingers && !isTapCancelled && duration <= TAP_MAX_DURATION_MS;
      resetTap();

      if (!shouldFire || stateRef.current.isListOpen) {
        return;
      }

      suppressClickUntilRef.current = Date.now() + CLICK_SUPPRESS_MS;
      triggerLightHaptic();
      stateRef.current.onToggleMode();
    };

    main.addEventListener("touchstart", onTouchStart, { passive: true });
    main.addEventListener("touchmove", onTouchMove, { passive: true });
    main.addEventListener("touchend", onTouchEnd, { passive: true });
    main.addEventListener("touchcancel", resetTap, { passive: true });

    return () => {
      main.removeEventListener("touchstart", onTouchStart);
      main.removeEventListener("touchmove", onTouchMove);
      main.removeEventListener("touchend", onTouchEnd);
      main.removeEventListener("touchcancel", resetTap);
      resetTap();
    };
  }, [mainRef, suppressClickUntilRef]);

  // コメントモード中の要素タップ横取りとキーボード操作（C / Escape）
  useEffect(() => {
    const main = mainRef.current;

    if (!main) {
      return;
    }

    const onDocumentClick = (event: MouseEvent) => {
      const {
        isListOpen: listOpen,
        isModeActive: modeActive,
        onPickTarget: pick,
      } = stateRef.current;

      if (!modeActive || listOpen) {
        return;
      }

      const target = event.target;

      if (!(target instanceof Element) || isCommentUiElement(target)) {
        return;
      }

      if (Date.now() < suppressClickUntilRef.current) {
        if (main.contains(target)) {
          event.preventDefault();
          event.stopPropagation();
        }

        return;
      }

      const anchorTarget = findClosestAnchorableElement(target, main);

      if (!anchorTarget) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      pick(anchorTarget);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) {
        return;
      }

      const current = stateRef.current;

      if (event.key === "Escape") {
        // コンテキストメニューやアイランド一覧が開いているときは、それぞれの側で Escape を処理させる。
        if (current.hasContextMenu || current.isListOpen) {
          return;
        }

        if (current.hasSelectedElement) {
          current.onClearTarget();
        } else if (current.isModeActive) {
          current.onToggleMode();
        }

        return;
      }

      if (
        event.key !== "c" ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }

      if (event.target instanceof Element && isEditableElement(event.target)) {
        return;
      }

      current.onToggleMode();
    };

    document.addEventListener("click", onDocumentClick, { capture: true });
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("click", onDocumentClick, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mainRef, suppressClickUntilRef]);
}

function blurActiveEditable(): void {
  const active = document.activeElement;

  if (active instanceof HTMLElement && isEditableElement(active)) {
    active.blur();
  }
}

function findClosestAnchorableElement(element: Element, boundary: HTMLElement): HTMLElement | null {
  let current: Element | null = element;

  while (current && current !== boundary) {
    if (current instanceof HTMLElement && isAnchorableElement(current)) {
      return boundary.contains(current) ? current : null;
    }
    current = current.parentElement;
  }

  return null;
}

function isEditableElement(element: Element | null): boolean {
  if (!(element instanceof HTMLElement)) {
    return false;
  }

  return (
    element.tagName === "INPUT" ||
    element.tagName === "TEXTAREA" ||
    element.tagName === "SELECT" ||
    element.isContentEditable
  );
}

function measureTouchGeometry(touches: TouchList): TouchGeometry {
  const points: { x: number; y: number }[] = Array.from(touches, (touch) => ({
    x: touch.clientX,
    y: touch.clientY,
  }));

  if (points.length === 0) {
    return { cx: 0, cy: 0, spread: 0 };
  }

  let sumX = 0;
  let sumY = 0;

  for (const point of points) {
    sumX += point.x;
    sumY += point.y;
  }

  const cx = sumX / points.length;
  const cy = sumY / points.length;
  let spread = 0;

  if (points.length >= 2) {
    let totalDistance = 0;
    let pairCount = 0;

    for (let i = 0; i < points.length; i += 1) {
      const a = points[i];

      if (!a) {
        continue;
      }

      for (let j = i + 1; j < points.length; j += 1) {
        const b = points[j];

        if (!b) {
          continue;
        }

        totalDistance += Math.hypot(a.x - b.x, a.y - b.y);
        pairCount += 1;
      }
    }

    spread = pairCount > 0 ? totalDistance / pairCount : 0;
  }

  return { cx, cy, spread };
}

function triggerLightHaptic(): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(10);
    }
  } catch {
    // 未対応環境では何もしない。
  }
}
