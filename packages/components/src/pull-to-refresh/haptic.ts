const hapticSwitchState: { element: HTMLLabelElement | null } = { element: null };

export function firePullToRefreshHaptic(): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(10);
    }
  } catch {
    // 未対応環境では何もしない。
  }

  try {
    // iOS のスイッチ型チェックボックスはラベル経由の click でシステム触覚が鳴る。
    hapticSwitchState.element?.click();
  } catch {
    // 切り替えできない環境では何もしない。
  }
}

export function registerHapticSwitchLabel(
  element: HTMLLabelElement | null,
): (() => void) | undefined {
  if (!element) {
    return;
  }

  hapticSwitchState.element = element;

  return () => {
    if (hapticSwitchState.element === element) {
      hapticSwitchState.element = null;
    }
  };
}
