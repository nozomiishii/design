import { autoUpdate, flip, hide, offset, shift, useFloating } from "@floating-ui/react";
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";

const TIP_GAP_PX = 10;
const TIP_EDGE_MARGIN_PX = 8;
const TIP_SIDE_PADDING_PX = 12;
const KEYBOARD_OPEN_THRESHOLD_PX = 60;
const KEYBOARD_MEASURE_THRESHOLD_PX = 100;
const KEYBOARD_MEASURE_DELTA_PX = 4;

export interface UseTooltipPositionOptions {
  isClosing: boolean;
  isReducedMotion: boolean;
  isTipFocused: boolean;
  onOutOfView: () => void;
  selectedElement: HTMLElement | null;
}

export interface UseTooltipPositionResult {
  floatingStyles: CSSProperties;
  isAbove: boolean;
  isPositioned: boolean;
  isSpacerActive: boolean;
  keyboardEstimate: number;
  setFloating: (node: HTMLDivElement | null) => void;
}

export function useTooltipPosition({
  isClosing,
  isReducedMotion,
  isTipFocused,
  onOutOfView,
  selectedElement,
}: UseTooltipPositionOptions): UseTooltipPositionResult {
  const [keyboardHeight, setKeyboardHeight] = useState(readCurrentKeyboardHeight);
  const [keyboardEstimate, setKeyboardEstimate] = useState<number>(estimateInitialKeyboardHeight);

  const floatingNodeRef = useRef<HTMLDivElement | null>(null);
  const measuredKeyboardRef = useRef(0);
  const keyboardEstimateRef = useRef(keyboardEstimate);
  const onOutOfViewRef = useRef(onOutOfView);

  useEffect(() => {
    keyboardEstimateRef.current = keyboardEstimate;
  }, [keyboardEstimate]);

  useEffect(() => {
    onOutOfViewRef.current = onOutOfView;
  }, [onOutOfView]);

  const padding = useMemo(
    () => ({
      bottom: keyboardHeight + TIP_EDGE_MARGIN_PX,
      left: TIP_SIDE_PADDING_PX,
      right: TIP_SIDE_PADDING_PX,
      top: TIP_EDGE_MARGIN_PX,
    }),
    [keyboardHeight],
  );

  const middleware = useMemo(
    () => [
      offset(TIP_GAP_PX),
      flip({ padding }),
      shift({ crossAxis: true, padding }),
      hide({ strategy: "referenceHidden" }),
    ],
    [padding],
  );

  const floating = useFloating({
    elements: { reference: selectedElement },
    middleware,
    open: selectedElement !== null,
    placement: "bottom-start",
    strategy: "fixed",
    whileElementsMounted: autoUpdate,
  });

  const { refs, update } = floating;

  const setFloating = useCallback(
    (node: HTMLDivElement | null) => {
      floatingNodeRef.current = node;
      refs.setFloating(node);
    },
    [refs],
  );

  // visualViewport からキーボード実測高さを更新し、ツールチップ位置を追従させる
  useEffect(() => {
    const vv = visualViewport;

    if (!vv) {
      return;
    }

    const syncViewport = () => {
      const keyboardNow = Math.max(0, readKeyboardHeight(vv));

      setKeyboardHeight((previous) =>
        keyboardNow === 0 || Math.abs(keyboardNow - previous) > KEYBOARD_MEASURE_DELTA_PX
          ? keyboardNow
          : previous,
      );

      if (
        keyboardNow > KEYBOARD_MEASURE_THRESHOLD_PX &&
        Math.abs(keyboardNow - measuredKeyboardRef.current) > KEYBOARD_MEASURE_DELTA_PX
      ) {
        measuredKeyboardRef.current = keyboardNow;
        setKeyboardEstimate(keyboardNow);
      }

      if (selectedElement) {
        update();
      }
    };

    vv.addEventListener("resize", syncViewport);
    vv.addEventListener("scroll", syncViewport);

    return () => {
      vv.removeEventListener("resize", syncViewport);
      vv.removeEventListener("scroll", syncViewport);
    };
  }, [selectedElement, update]);

  // 選択時および入力欄フォーカス時に、選択要素をキーボード上のセーフゾーンへ寄せる
  useEffect(() => {
    if (!selectedElement) {
      return;
    }

    scrollElementIntoSafeZone(
      selectedElement,
      floatingNodeRef.current,
      keyboardEstimateRef.current,
      isReducedMotion,
    );
  }, [isReducedMotion, isTipFocused, selectedElement]);

  // 入力中でないときに選択要素が画面外へ出た、または DOM から消えたら閉じる
  const isReferenceHidden = Boolean(floating.middlewareData.hide?.referenceHidden);
  const isWriting = isTipFocused || keyboardHeight > KEYBOARD_OPEN_THRESHOLD_PX;

  useEffect(() => {
    if (isClosing || isWriting || !selectedElement || !floating.isPositioned) {
      return;
    }

    if (!selectedElement.isConnected) {
      onOutOfViewRef.current();

      return;
    }

    if (!isReferenceHidden) {
      return;
    }

    const rect = selectedElement.getBoundingClientRect();
    const viewportHeight = visualViewport?.height ?? innerHeight;

    if (rect.bottom <= 0 || rect.top >= viewportHeight) {
      onOutOfViewRef.current();
    }
  }, [floating.isPositioned, isClosing, isReferenceHidden, isWriting, selectedElement]);

  return {
    floatingStyles: floating.floatingStyles,
    isAbove: floating.placement.startsWith("top"),
    isPositioned: floating.isPositioned,
    isSpacerActive: selectedElement !== null && isTipFocused,
    keyboardEstimate,
    setFloating,
  };
}

function estimateInitialKeyboardHeight(): number {
  try {
    return Math.max(280, Math.round(innerHeight * 0.45));
  } catch {
    return 320;
  }
}

function readCurrentKeyboardHeight(): number {
  try {
    return visualViewport ? Math.max(0, readKeyboardHeight(visualViewport)) : 0;
  } catch {
    return 0;
  }
}

function readKeyboardHeight(vv: VisualViewport): number {
  return innerHeight - vv.height - vv.offsetTop;
}

function scrollElementIntoSafeZone(
  element: HTMLElement,
  tip: HTMLDivElement | null,
  keyboardEstimate: number,
  isReducedMotion: boolean,
): void {
  const vv = visualViewport;
  const viewportHeight = vv ? vv.height : innerHeight;
  const keyboardNow = vv ? readKeyboardHeight(vv) : 0;
  const safeBottom =
    keyboardNow > KEYBOARD_OPEN_THRESHOLD_PX ? viewportHeight : viewportHeight - keyboardEstimate;
  const tipHeight = tip?.offsetHeight ?? 0;

  if (!tipHeight) {
    return;
  }

  const rect = element.getBoundingClientRect();
  const overflow = rect.bottom + TIP_GAP_PX + tipHeight - (safeBottom - TIP_EDGE_MARGIN_PX);

  if (overflow <= 1) {
    return;
  }

  const delta = Math.min(overflow, Math.max(0, rect.top - TIP_EDGE_MARGIN_PX));

  if (delta <= 1) {
    return;
  }

  scrollBy({
    behavior: isReducedMotion ? "auto" : "smooth",
    top: delta,
  });
}
