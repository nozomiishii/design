import { useCallback, useEffect, useRef, useState } from "react";
import { firePullRefreshHaptic } from "./haptic";
import { PTR_HOLD, PTR_THRESHOLD, type PtrPhase } from "./ptr-mascot";

// プルトゥリフレッシュの引っ張り判定フック。
// 表示部品 PtrMascot は pullHeight / phase を受けて表示だけを担い、
// 引っ張り判定は操作側 (ホスト) の責務という切り分け。
// スクロール量の取得方法はホストごとに違うため、getScrollTop を
// ホストから受け取る (このフック自体は特定のスクロール要素に依存しない)。
const PTR_MAX = 84;

export function usePullToRefresh(opts: {
  active: boolean;
  containsTarget?: (target: EventTarget | null) => boolean;
  getScrollTop: () => number;
  onRefresh: () => void;
}): { phase: PtrPhase; pullHeight: number } {
  const [pullHeight, setPullHeight] = useState(0);
  const [phase, setPhase] = useState<PtrPhase>("idle");
  const startYRef = useRef<null | number>(null);
  const heightRef = useRef(0);
  const phaseRef = useRef<PtrPhase>("idle");
  const holdTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null);
  const optsRef = useRef(opts);

  useEffect(() => {
    optsRef.current = opts;
  }, [opts]);

  const setPtr = useCallback((height: number, next: PtrPhase) => {
    heightRef.current = height;
    phaseRef.current = next;
    setPullHeight(height);
    setPhase(next);
  }, []);

  useEffect(() => {
    if (!opts.active) {
      startYRef.current = null;

      if (phaseRef.current !== "refreshing") {
        setPtr(0, "idle");
      }

      return;
    }

    const onTouchStart = (e: TouchEvent) => {
      if (phaseRef.current === "refreshing") {
        return;
      }

      if (e.touches.length !== 1) {
        return;
      }

      if (optsRef.current.getScrollTop() > 2) {
        return;
      }

      if (optsRef.current.containsTarget && !optsRef.current.containsTarget(e.target)) {
        return;
      }

      if ((e.target as null | { closest?: HTMLElement["closest"] })?.closest?.("textarea, input")) {
        return;
      }

      const touch = e.touches[0];

      if (!touch) {
        return;
      }

      startYRef.current = touch.clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      const startY = startYRef.current;

      if (startY === null) {
        return;
      }

      if (optsRef.current.getScrollTop() > 2) {
        startYRef.current = null;
        setPtr(0, "idle");

        return;
      }

      const touch = e.touches[0];

      if (!touch) {
        return;
      }

      const delta = touch.clientY - startY;

      if (delta <= 0) {
        // 指を上へ戻したらそのタッチでは完全に解除する。開始位置を
        // 残したまま再び下げると、元の開始位置からの距離で測るため
        // わずかな下げ直しでしきい値を超えて最新化が走ってしまう。
        startYRef.current = null;
        setPtr(0, "idle");

        return;
      }

      if (delta > 8) {
        e.preventDefault();
      }

      const visual = Math.min(PTR_MAX, delta * 0.55);
      setPtr(visual, visual >= PTR_THRESHOLD ? "ready" : "pulling");
    };
    const onTouchEnd = () => {
      const startY = startYRef.current;
      startYRef.current = null;

      if (startY === null) {
        return;
      }

      if (phaseRef.current === "ready" || heightRef.current >= PTR_THRESHOLD) {
        // 更新が確定したこの瞬間だけ触覚を鳴らす (引っ張り中・離す前は鳴らさない)。
        firePullRefreshHaptic();
        setPtr(PTR_HOLD, "refreshing");
        optsRef.current.onRefresh();

        if (holdTimerRef.current) {
          clearTimeout(holdTimerRef.current);
        }

        holdTimerRef.current = setTimeout(() => {
          setPtr(0, "idle");
        }, 2200);
      } else {
        setPtr(0, "idle");
      }
    };

    addEventListener("touchstart", onTouchStart, { passive: true });
    addEventListener("touchmove", onTouchMove, { passive: false });
    addEventListener("touchend", onTouchEnd);
    addEventListener("touchcancel", onTouchEnd);

    return () => {
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchmove", onTouchMove);
      removeEventListener("touchend", onTouchEnd);
      removeEventListener("touchcancel", onTouchEnd);
    };
  }, [opts.active, setPtr]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  return { phase, pullHeight };
}
