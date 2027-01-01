import { useCallback, useEffect, useRef } from "react";
import { tv } from "tailwind-variants";
import borderFragmentShader from "./iridescent-border.frag";
import { ShaderCanvas, type ShaderFrameContext, STATIC_FRAME_TIME } from "./shader-canvas";

export interface IridescentBorderProps {
  animated?: boolean | undefined;
  className?: string | undefined;
  // 角丸半径（px）。未指定または負の値のときは短辺の半分のピル形になる。
  radiusPx?: number | undefined;
}

const BORDER_UNIFORMS = ["u_size", "u_dpr", "u_time", "u_radius"] as const;

const borderStyles = tv({
  slots: {
    fallback: "block size-full iridescent-border-fallback",
    root: "pointer-events-none absolute inset-0 block rounded-[inherit]",
  },
  variants: {
    pill: {
      false: { fallback: "rounded-[inherit]" },
      true: { fallback: "rounded-full" },
    },
  },
});

export function IridescentBorder({
  animated = true,
  className,
  radiusPx = -1,
}: IridescentBorderProps) {
  const radiusRef = useRef(radiusPx);

  useEffect(() => {
    radiusRef.current = radiusPx;
  }, [radiusPx]);

  // iridescent-border.frag は角丸半径 radiusPx と単位を揃えるため CSS ピクセル基準で距離計算する。
  // そのため u_size には canvas.width ではなく canvas.clientWidth / clientHeight を渡す。
  const handleDraw = useCallback(
    ({ age, canvas, dpr, gl, isStatic, uniforms }: ShaderFrameContext) => {
      gl.uniform2f(uniforms.u_size ?? null, canvas.clientWidth, canvas.clientHeight);
      gl.uniform1f(uniforms.u_dpr ?? null, dpr);
      gl.uniform1f(uniforms.u_time ?? null, isStatic ? STATIC_FRAME_TIME : age);
      gl.uniform1f(uniforms.u_radius ?? null, radiusRef.current);
    },
    [],
  );

  const styles = borderStyles({ pill: radiusPx < 0 });

  return (
    <span aria-hidden="true" className={styles.root({ className })}>
      <ShaderCanvas
        alpha
        animated={animated}
        fallback={
          <span
            aria-hidden="true"
            className={styles.fallback()}
            data-animated={animated ? "true" : "false"}
            style={radiusPx >= 0 ? { borderRadius: radiusPx } : undefined}
          />
        }
        fragmentShader={borderFragmentShader}
        onDraw={handleDraw}
        renderKey={radiusPx}
        uniformNames={BORDER_UNIFORMS}
      />
    </span>
  );
}
