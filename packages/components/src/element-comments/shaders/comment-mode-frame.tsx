import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { ShaderCanvas, type ShaderFrameContext, STATIC_FRAME_TIME } from "../../shaders";
import frameFragmentShader from "./comment-mode-frame.frag";

const FRAME_UNIFORMS = ["u_size", "u_dpr", "u_time", "u_age", "u_bottom_radius"] as const;
const SAFE_AREA_BOTTOM_CORNER_RADIUS_PX = 50;

export function CommentModeFrame({
  animated = true,
  className,
  style,
}: {
  animated?: boolean;
  className?: string;
  style?: CSSProperties | undefined;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [bottomRadius, setBottomRadius] = useState(0);
  const bottomRadiusRef = useRef(0);

  useEffect(() => {
    bottomRadiusRef.current = bottomRadius;
  }, [bottomRadius]);

  // 画面下端が端末の安全領域（物理角丸・ホームバー）に接しているときだけ下隅を丸める
  useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return;
    }

    const syncBottomRadius = () => {
      const paddingBottom = getComputedStyle(root).paddingBottom;
      const insetBottom = paddingBottom.endsWith("px") ? Number(paddingBottom.slice(0, -2)) : 0;
      const nextRadius =
        Number.isFinite(insetBottom) && insetBottom > 0 ? SAFE_AREA_BOTTOM_CORNER_RADIUS_PX : 0;

      bottomRadiusRef.current = nextRadius;
      setBottomRadius(nextRadius);
    };

    const rafId = requestAnimationFrame(syncBottomRadius);
    const vv = visualViewport;

    addEventListener("resize", syncBottomRadius);
    vv?.addEventListener("resize", syncBottomRadius);

    return () => {
      cancelAnimationFrame(rafId);
      removeEventListener("resize", syncBottomRadius);
      vv?.removeEventListener("resize", syncBottomRadius);
    };
  }, []);

  const handleDraw = useCallback(
    ({ age, canvas, dpr, gl, isStatic, uniforms }: ShaderFrameContext) => {
      gl.uniform2f(uniforms.u_size ?? null, canvas.clientWidth, canvas.clientHeight);
      gl.uniform1f(uniforms.u_dpr ?? null, dpr);
      gl.uniform1f(uniforms.u_time ?? null, isStatic ? STATIC_FRAME_TIME : age);
      gl.uniform1f(uniforms.u_age ?? null, isStatic ? 10 : age);
      gl.uniform1f(uniforms.u_bottom_radius ?? null, bottomRadiusRef.current);
    },
    [],
  );

  const rootClassName = ["pointer-events-none", className].filter(Boolean).join(" ");
  const animatedAttr = animated ? "true" : "false";
  const cornerRadiusClass = bottomRadius > 0 ? "rounded-b-[50px]" : "";

  const fallback = (
    <span aria-hidden="true" className="absolute inset-0 block overflow-hidden">
      <span
        className={`absolute inset-0 block ec-iridescent-ring-fallback border-[6px] opacity-65 blur-xs ${cornerRadiusClass}`}
        data-animated={animatedAttr}
      />
      <span
        className={`absolute inset-0 block ec-iridescent-ring-fallback border-[3px] opacity-95 blur-[1.5px] ${cornerRadiusClass}`}
        data-animated={animatedAttr}
      />
    </span>
  );

  return (
    <div
      aria-hidden="true"
      className={rootClassName}
      data-comment-ui=""
      ref={rootRef}
      style={{
        ...style,
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      <ShaderCanvas
        alpha
        animated={animated}
        fallback={fallback}
        fragmentShader={frameFragmentShader}
        onDraw={handleDraw}
        renderKey={bottomRadius}
        uniformNames={FRAME_UNIFORMS}
      />
    </div>
  );
}
