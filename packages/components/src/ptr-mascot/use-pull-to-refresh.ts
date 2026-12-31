import { useCallback, useEffect, useRef, useState } from "react";
import { firePullRefreshHaptic } from "./haptic";
import { PTR_HOLD, PTR_THRESHOLD, type PtrPhase } from "./ptr-mascot";

const PTR_MAX = 84;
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
  onHaptic = firePullRefreshHaptic,
  onRefresh,
}: UsePullToRefreshOptions): { phase: PtrPhase; pullHeight: number } {
  const [pullHeight, setPullHeight] = useState(0);
  const [phase, setPhase] = useState<PtrPhase>("idle");
  const startYRef = useRef<null | number>(null);
  const phaseRef = useRef<PtrPhase>("idle");
  const holdTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null);
  const callbacksRef = useRef({ containsTarget, getScrollTop, onHaptic, onRefresh });

  useEffect(() => {
    callbacksRef.current = { containsTarget, getScrollTop, onHaptic, onRefresh };
  }, [containsTarget, getScrollTop, onHaptic, onRefresh]);

  const setPtr = useCallback((height: number, nextPhase: PtrPhase) => {
    phaseRef.current = nextPhase;
    setPullHeight(height);
    setPhase(nextPhase);
  }, []);

  useEffect(() => {
    if (!active) {
      startYRef.current = null;

      if (phaseRef.current !== "refreshing") {
        setPtr(0, "idle");
      }

      return;
    }

    const cancelPull = () => {
      startYRef.current = null;

      if (phaseRef.current !== "refreshing") {
        setPtr(0, "idle");
      }
    };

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

      if (
        event.target instanceof Element &&
        event.target.closest("textarea, input, select, [contenteditable]")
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

      const visualHeight = Math.min(PTR_MAX, delta * PULL_DAMPING);
      setPtr(visualHeight, visualHeight >= PTR_THRESHOLD ? "ready" : "pulling");
    };

    const onTouchEnd = () => {
      const startY = startYRef.current;
      startYRef.current = null;

      if (startY === null) {
        return;
      }

      if (phaseRef.current !== "ready") {
        setPtr(0, "idle");

        return;
      }

      setPtr(PTR_HOLD, "refreshing");

      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
      }

      holdTimerRef.current = setTimeout(() => {
        holdTimerRef.current = null;
        setPtr(0, "idle");
      }, REFRESH_HOLD_MS);

      callbacksRef.current.onHaptic();
      void callbacksRef.current.onRefresh();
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
  }, [active, setPtr]);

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
