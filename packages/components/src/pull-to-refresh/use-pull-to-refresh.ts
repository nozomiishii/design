import { useCallback, useEffect, useRef, useState } from "react";
import { firePullToRefreshHaptic } from "./haptic";
import {
  PULL_TO_REFRESH_HOLD,
  PULL_TO_REFRESH_THRESHOLD,
  type PullToRefreshPhase,
} from "./pull-to-refresh";

const PULL_TO_REFRESH_MAX = 84;
const PULL_DAMPING = 0.55;
const SCROLL_TOP_TOLERANCE = 2;
const DRAG_ACTIVATE_PX = 8;
const REFRESH_HOLD_MS = 2200;

export interface UsePullToRefreshOptions {
  active: boolean;
  containsTarget?: (target: EventTarget | null) => boolean;
  getScrollTop: () => number;
  onHaptic?: () => void;
  onRefresh: () => Promise<void> | void;
}

export function usePullToRefresh({
  active,
  containsTarget,
  getScrollTop,
  onHaptic = firePullToRefreshHaptic,
  onRefresh,
}: UsePullToRefreshOptions): { phase: PullToRefreshPhase; pullHeight: number } {
  const [pullHeight, setPullHeight] = useState(0);
  const [phase, setPhase] = useState<PullToRefreshPhase>("idle");
  const startYRef = useRef<null | number>(null);
  const phaseRef = useRef<PullToRefreshPhase>("idle");
  const holdTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null);
  const callbacksRef = useRef({ containsTarget, getScrollTop, onHaptic, onRefresh });

  useEffect(() => {
    callbacksRef.current = { containsTarget, getScrollTop, onHaptic, onRefresh };
  }, [containsTarget, getScrollTop, onHaptic, onRefresh]);

  const setPullState = useCallback((height: number, nextPhase: PullToRefreshPhase) => {
    phaseRef.current = nextPhase;
    setPullHeight(height);
    setPhase(nextPhase);
  }, []);

  useEffect(() => {
    const cancelPull = () => {
      startYRef.current = null;

      if (phaseRef.current !== "refreshing") {
        setPullState(0, "idle");
      }
    };

    if (!active) {
      cancelPull();

      return;
    }

    const onTouchStart = (event: TouchEvent) => {
      if (phaseRef.current === "refreshing") {
        return;
      }

      if (event.touches.length !== 1) {
        cancelPull();

        return;
      }

      const { containsTarget: checkTarget, getScrollTop: readScrollTop } = callbacksRef.current;

      if (readScrollTop() > SCROLL_TOP_TOLERANCE) {
        return;
      }

      if (checkTarget && !checkTarget(event.target)) {
        return;
      }

      const targetElement = resolveTargetElement(event.target);

      if (
        targetElement?.closest(
          'textarea, input, select, [contenteditable]:not([contenteditable="false"])',
        )
      ) {
        return;
      }

      const touch = event.touches[0];

      if (touch) {
        startYRef.current = touch.clientY;
      }
    };

    const onTouchMove = (event: TouchEvent) => {
      const startY = startYRef.current;

      if (startY === null) {
        return;
      }

      if (
        event.touches.length !== 1 ||
        callbacksRef.current.getScrollTop() > SCROLL_TOP_TOLERANCE
      ) {
        cancelPull();

        return;
      }

      const touch = event.touches[0];

      if (!touch) {
        return;
      }

      const delta = touch.clientY - startY;

      if (delta <= 0) {
        cancelPull();

        return;
      }

      if (delta > DRAG_ACTIVATE_PX && event.cancelable) {
        event.preventDefault();
      }

      const visualHeight = Math.min(PULL_TO_REFRESH_MAX, delta * PULL_DAMPING);
      setPullState(visualHeight, visualHeight >= PULL_TO_REFRESH_THRESHOLD ? "ready" : "pulling");
    };

    const onTouchEnd = () => {
      const startY = startYRef.current;
      startYRef.current = null;

      if (startY === null) {
        return;
      }

      if (phaseRef.current !== "ready") {
        setPullState(0, "idle");

        return;
      }

      setPullState(PULL_TO_REFRESH_HOLD, "refreshing");

      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
      }

      holdTimerRef.current = setTimeout(() => {
        holdTimerRef.current = null;
        setPullState(0, "idle");
      }, REFRESH_HOLD_MS);

      callbacksRef.current.onHaptic();
      void Promise.resolve(callbacksRef.current.onRefresh()).catch(() => {
        // 利用側の更新失敗は非同期未処理例外にしない。
      });
    };

    addEventListener("touchstart", onTouchStart, { passive: true });
    addEventListener("touchmove", onTouchMove, { passive: false });
    addEventListener("touchend", onTouchEnd);
    addEventListener("touchcancel", cancelPull);

    return () => {
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchmove", onTouchMove);
      removeEventListener("touchend", onTouchEnd);
      removeEventListener("touchcancel", cancelPull);
    };
  }, [active, setPullState]);

  useEffect(() => {
    return () => {
      if (!holdTimerRef.current) {
        return;
      }

      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    };
  }, []);

  return { phase, pullHeight };
}

function resolveTargetElement(target: EventTarget | null): Element | null {
  if (target instanceof Element) {
    return target;
  }

  if (target instanceof Node) {
    return target.parentElement;
  }

  return null;
}
