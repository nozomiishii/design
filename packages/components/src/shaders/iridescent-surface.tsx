import { tv } from "tailwind-variants";
import surfaceFragmentShader from "./iridescent-surface.frag";
import { ShaderCanvas, type ShaderFrameContext, STATIC_FRAME_TIME } from "./shader-canvas";

export interface IridescentSurfaceProps {
  animated?: boolean | undefined;
  className?: string | undefined;
}

const SURFACE_UNIFORMS = ["u_size", "u_dpr", "u_time"] as const;

const surfaceStyles = tv({
  slots: {
    canvas: "rounded-[inherit]",
    fallback: "absolute inset-0 block iridescent-surface-fallback rounded-[inherit]",
  },
});

export function IridescentSurface({ animated = true, className }: IridescentSurfaceProps) {
  const styles = surfaceStyles();

  return (
    <ShaderCanvas
      animated={animated}
      className={styles.canvas({ className })}
      fallback={
        <span
          aria-hidden="true"
          className={styles.fallback({ className })}
          data-animated={animated ? "true" : "false"}
        />
      }
      fragmentShader={surfaceFragmentShader}
      onDraw={drawSurface}
      uniformNames={SURFACE_UNIFORMS}
    />
  );
}

// iridescent-surface.frag は gl_FragCoord.xy / u_size で 0〜1 の UV を計算するため、
// u_size には描画バッファ解像度（canvas.width, canvas.height）を渡す。
function drawSurface({ age, canvas, dpr, gl, isStatic, uniforms }: ShaderFrameContext): void {
  gl.uniform2f(uniforms.u_size ?? null, canvas.width, canvas.height);
  gl.uniform1f(uniforms.u_dpr ?? null, dpr);
  gl.uniform1f(uniforms.u_time ?? null, isStatic ? STATIC_FRAME_TIME : age);
}
