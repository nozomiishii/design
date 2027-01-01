import { tv } from "tailwind-variants";
import frameFragmentShader from "./iridescent-frame.frag";
import { ShaderCanvas, type ShaderFrameContext, STATIC_FRAME_TIME } from "./shader-canvas";

export interface IridescentFrameProps {
  animated?: boolean | undefined;
  className?: string | undefined;
}

const FRAME_UNIFORMS = ["u_size", "u_dpr", "u_time", "u_age"] as const;

const FRAME_FALLBACK = (
  <>
    <span aria-hidden="true" className="absolute inset-0 block">
      <span
        aria-hidden="true"
        className="absolute inset-0 block"
        data-iridescent-frame-layer="wash"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 block"
          data-iridescent-frame-shape="wash"
        />
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 block"
        data-iridescent-frame-layer="glow"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 block"
          data-iridescent-frame-shape="glow"
        />
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 block"
        data-iridescent-frame-layer="ridge"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 block"
          data-iridescent-frame-shape="ridge"
        />
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 block"
        data-iridescent-frame-layer="energy"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 block"
          data-iridescent-frame-shape="energy"
        />
      </span>
    </span>
    <span aria-hidden="true" className="absolute inset-0 block" data-iridescent-frame-layer="flash">
      <span
        aria-hidden="true"
        className="absolute inset-0 block"
        data-iridescent-frame-shape="flash"
      />
    </span>
    <span aria-hidden="true" data-iridescent-frame-corner="bl" />
    <span aria-hidden="true" data-iridescent-frame-corner="br" />
  </>
);

const frameRoot = tv({
  base: "pointer-events-none absolute inset-0",
});

export function IridescentFrame({ animated = true, className }: IridescentFrameProps) {
  return (
    <div
      aria-hidden="true"
      className={frameRoot({ className })}
      data-animated={animated ? "true" : "false"}
    >
      <ShaderCanvas
        alpha
        animated={animated}
        fallback={FRAME_FALLBACK}
        fragmentShader={frameFragmentShader}
        onDraw={drawFrame}
        uniformNames={FRAME_UNIFORMS}
      />
    </div>
  );
}

// iridescent-frame.frag は下隅の 50px 角丸や 30px の幅を CSS ピクセル基準で計算するため、
// u_size には canvas.clientWidth / clientHeight を渡す。
function drawFrame({ age, canvas, dpr, gl, isStatic, uniforms }: ShaderFrameContext): void {
  gl.uniform2f(uniforms.u_size ?? null, canvas.clientWidth, canvas.clientHeight);
  gl.uniform1f(uniforms.u_dpr ?? null, dpr);
  gl.uniform1f(uniforms.u_time ?? null, isStatic ? STATIC_FRAME_TIME : age);
  gl.uniform1f(uniforms.u_age ?? null, isStatic ? 10 : age);
}
