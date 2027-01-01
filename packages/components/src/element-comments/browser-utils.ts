import { useEffect, useState } from "react";

export function clearWindowSelection(): void {
  try {
    getSelection()?.removeAllRanges();
  } catch {
    // 選択解除できない環境では何もしない。
  }
}

export function triggerLightHaptic(): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(10);
    }
  } catch {
    // 未対応環境では何もしない。
  }
}

export function useIsReducedMotion(): boolean {
  const [isReducedMotion, setIsReducedMotion] = useState(isReducedMotionPreferred);

  useEffect(() => {
    if (typeof matchMedia !== "function") {
      return;
    }

    const mediaQuery = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => {
      setIsReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", onChange);

    return () => {
      mediaQuery.removeEventListener("change", onChange);
    };
  }, []);

  return isReducedMotion;
}

function isReducedMotionPreferred(): boolean {
  try {
    return (
      typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
}
