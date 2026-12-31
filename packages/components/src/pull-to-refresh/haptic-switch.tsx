import { useId } from "react";
import { registerHapticSwitchLabel } from "./haptic";

// iOS のスイッチ触覚を鳴らすための隠しスイッチ（アプリルートに 1 つ配置する）。
// display:none では切り替えが効かない環境があるため、2px の透明ボックスに収める。
export function HapticSwitch() {
  const inputId = useId();

  return (
    <label
      aria-hidden="true"
      className="pointer-events-none fixed bottom-0 left-0 size-0.5 overflow-hidden opacity-0"
      data-comment-ui=""
      htmlFor={inputId}
      ref={registerHapticSwitchLabel}
    >
      <span className="sr-only">触覚フィードバック</span>
      <input
        aria-hidden="true"
        className="m-0 pull-to-refresh-haptic-switch-input"
        id={inputId}
        ref={attachSwitchAttribute}
        tabIndex={-1}
        type="checkbox"
      />
    </label>
  );
}

function attachSwitchAttribute(element: HTMLInputElement | null): void {
  element?.setAttribute("switch", "");
}
