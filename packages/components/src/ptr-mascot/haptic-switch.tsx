import { setHapticSwitchLabel } from "./haptic";

// 隠しスイッチの常駐要素 (アプリのルートに1つだけ置く)。
// display:none は切り替え自体が効かなくなる可能性があるため使わず、
// 2px の箱に overflow:hidden で収め、opacity:0 + pointer-events:none で
// 視覚・操作・レイアウト・スクロールへ影響しない形にする。
// data-comment-ui を付け、コメントモードのタップ横取り対象から外す。
export function HapticSwitch() {
  return (
    <label
      aria-hidden="true"
      data-comment-ui
      ref={setHapticSwitchLabel}
      style={{
        bottom: 0,
        height: 2,
        left: 0,
        opacity: 0,
        overflow: "hidden",
        pointerEvents: "none",
        position: "fixed",
        width: 2,
      }}
    >
      <input
        aria-hidden="true"
        className="ptr-haptic-switch-input"
        ref={(el) => {
          if (el) {
            el.setAttribute("switch", "");
          }
        }}
        style={{ margin: 0 }}
        tabIndex={-1}
        type="checkbox"
      />
    </label>
  );
}
