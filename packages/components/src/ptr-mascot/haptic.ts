// プル更新確定の瞬間の触覚フィードバック。
// Web ページからは Taptic Engine を直接叩けず、iOS の WebView は
// navigator.vibrate にも未対応。代わりに、iOS のスイッチ型チェック
// ボックス (appearance: switch) を切り替えるとシステム側の触覚が
// カチッと鳴る仕様を利用し、画面に見えない隠しスイッチ
// (HapticSwitch) をプログラムからラベル経由で切り替える。
const hapticSwitchLabel: { el: HTMLLabelElement | null } = { el: null };

export function firePullRefreshHaptic() {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      // Android 等で navigator.vibrate が使える環境では短い振動 (10ms) も併用する。
      navigator.vibrate(10);
    }
  } catch {
    // 振動できない環境では何もしない。
  }

  try {
    // ラベルの click() はラベルに紐づくスイッチを1回切り替える。
    // touchend ハンドラ内 (ユーザー操作の文脈) で同期的に呼ぶ。
    // 鳴らない環境では何も起きなくてよい (フォールバック・エラー表示なし)。
    hapticSwitchLabel.el?.click();
  } catch {
    // 切り替えできない環境では何もしない。
  }
}

export function setHapticSwitchLabel(el: HTMLLabelElement | null) {
  hapticSwitchLabel.el = el;
}
