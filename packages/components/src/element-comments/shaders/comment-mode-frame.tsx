import type { CSSProperties } from "react";
import { ShaderCanvas, type ShaderFrameContext, STATIC_FRAME_TIME } from "../../shaders";
import frameFragmentShader from "./comment-mode-frame.frag";

const FRAME_UNIFORMS = ["u_size", "u_dpr", "u_time", "u_age"] as const;

export function CommentModeFrame({
  animated = true,
  className,
  style,
}: {
  animated?: boolean;
  className?: string;
  style?: CSSProperties | undefined;
}) {
  const rootClassName = ["pointer-events-none", className].filter(Boolean).join(" ");
  const animatedAttr = animated ? "true" : "false";

  const fallback = (
    <span aria-hidden="true" className="absolute inset-0 block overflow-hidden">
      <span
        className="absolute inset-0 block ec-iridescent-ring-fallback rounded-b-[50px] border-[6px] opacity-65 blur-xs"
        data-animated={animatedAttr}
      />
      <span
        className="absolute inset-0 block ec-iridescent-ring-fallback rounded-b-[50px] border-[3px] opacity-95 blur-[1.5px]"
        data-animated={animatedAttr}
      />
    </span>
  );

  return (
    <div aria-hidden="true" className={rootClassName} data-comment-ui="" style={style}>
      <ShaderCanvas
        alpha
        animated={animated}
        fallback={fallback}
        fragmentShader={frameFragmentShader}
        onDraw={drawFrame}
        uniformNames={FRAME_UNIFORMS}
      />
    </div>
  );
}

function drawFrame({ age, canvas, dpr, gl, isStatic, uniforms }: ShaderFrameContext): void {
  gl.uniform2f(uniforms.u_size ?? null, canvas.clientWidth, canvas.clientHeight);
  gl.uniform1f(uniforms.u_dpr ?? null, dpr);
  gl.uniform1f(uniforms.u_time ?? null, isStatic ? STATIC_FRAME_TIME : age);
  gl.uniform1f(uniforms.u_age ?? null, isStatic ? 10 : age);
}
