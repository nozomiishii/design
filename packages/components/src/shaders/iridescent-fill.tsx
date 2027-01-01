import { useCallback, useEffect, useRef } from "react";
import { tv } from "tailwind-variants";
import fillFragmentShader from "./iridescent-fill.frag";
import { ShaderCanvas, type ShaderFrameContext, STATIC_FRAME_TIME } from "./shader-canvas";

export interface IridescentFillProps {
  animated?: boolean | undefined;
  className?: string | undefined;
  dimmed?: boolean | undefined;
}

const FILL_UNIFORMS = ["u_size", "u_time", "u_dim"] as const;

const fillStyles = tv({
  slots: {
    canvas: "rounded-[inherit]",
    fallback: "absolute inset-0 block overflow-hidden rounded-[inherit]",
    fallbackSurface: "absolute inset-0 block iridescent-surface-fallback rounded-[inherit]",
    fallbackVeil: "absolute inset-0 block rounded-[inherit] bg-white opacity-52",
  },
});

export function IridescentFill({
  animated = true,
  className,
  dimmed = false,
}: IridescentFillProps) {
  const dimmedRef = useRef(dimmed);

  useEffect(() => {
    dimmedRef.current = dimmed;
  }, [dimmed]);

  // iridescent-fill.frag は gl_FragCoord.xy / u_size で UV を計算するため、
  // u_size には描画バッファ解像度（canvas.width, canvas.height）を渡す。
  const handleDraw = useCallback(({ age, canvas, gl, isStatic, uniforms }: ShaderFrameContext) => {
    gl.uniform2f(uniforms.u_size ?? null, canvas.width, canvas.height);
    gl.uniform1f(uniforms.u_time ?? null, isStatic ? STATIC_FRAME_TIME : age);
    gl.uniform1f(uniforms.u_dim ?? null, dimmedRef.current ? 1 : 0);
  }, []);

  const styles = fillStyles();
  const fallback = (
    <span aria-hidden="true" className={styles.fallback({ className })}>
      <span
        className={styles.fallbackSurface()}
        data-animated={animated ? "true" : "false"}
        data-dimmed={dimmed ? "true" : "false"}
      />
      {dimmed ? <span className={styles.fallbackVeil()} /> : null}
    </span>
  );

  return (
    <ShaderCanvas
      animated={animated}
      className={styles.canvas({ className })}
      fallback={fallback}
      fragmentShader={fillFragmentShader}
      onDraw={handleDraw}
      renderKey={dimmed ? 1 : 0}
      uniformNames={FILL_UNIFORMS}
    />
  );
}
