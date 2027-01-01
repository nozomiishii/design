import { useCallback, useEffect, useRef } from "react";
import { tv } from "tailwind-variants";
import { GLSL_PALETTE_AND_TRIWAVE, STATIC_FRAME_TIME } from "./glsl-common";
import { ShaderCanvas, type ShaderFrameContext } from "./shader-canvas";

export interface IridescentFillProps {
  animated?: boolean | undefined;
  className?: string | undefined;
  dimmed?: boolean | undefined;
}

const FILL_UNIFORMS = ["u_size", "u_time", "u_dim"] as const;

const FILL_FRAGMENT_SHADER = `
precision highp float;
uniform vec2 u_size;
uniform float u_time;
uniform float u_dim;
${GLSL_PALETTE_AND_TRIWAVE}
void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  vec2 c = uv - 0.5;
  float ang = atan(c.y, c.x) / 6.2831853 + 0.5;
  float r = length(c) * 2.0;
  float t = u_time;
  float wob = sin(ang * 12.5663706 + t * 0.4) * 0.025
            + sin(r * 4.0 - t * 0.55) * 0.02;
  float phase = ang + wob + t * 0.03;
  vec3 col = finishSurfaceColor(phase, ang, t, 1.28);
  float dlum = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 pale = mix(mix(col, vec3(dlum), 0.22), vec3(1.0), 0.52);
  col = mix(col, pale, u_dim);
  gl_FragColor = vec4(col, 1.0);
}
`;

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
      fragmentShader={FILL_FRAGMENT_SHADER}
      onDraw={handleDraw}
      renderKey={dimmed ? 1 : 0}
      uniformNames={FILL_UNIFORMS}
    />
  );
}
