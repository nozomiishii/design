import { useCallback, useEffect, useRef } from "react";
import { tv } from "tailwind-variants";
import { GLSL_PALETTE_AND_TRIWAVE, STATIC_FRAME_TIME } from "./glsl-common";
import { ShaderCanvas, type ShaderFrameContext } from "./shader-canvas";

export interface IridescentBorderProps {
  animated?: boolean | undefined;
  className?: string | undefined;
  // 角丸半径（px）。未指定または負の値のときは短辺の半分（ピル形）になる。
  radiusPx?: number | undefined;
}

const BORDER_UNIFORMS = ["u_size", "u_dpr", "u_time", "u_radius"] as const;

const BORDER_FRAGMENT_SHADER = `
precision highp float;
uniform vec2 u_size;
uniform float u_dpr;
uniform float u_time;
uniform float u_radius;
${GLSL_PALETTE_AND_TRIWAVE}
void main() {
  vec2 p = gl_FragCoord.xy / u_dpr;
  vec2 halfSize = u_size * 0.5;
  float maxRadius = min(halfSize.x, halfSize.y);
  float radius = min(u_radius < 0.0 ? maxRadius : u_radius, maxRadius);
  vec2 q = abs(p - halfSize) - (halfSize - vec2(radius));
  float sd = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - radius;
  vec2 c = p - halfSize;
  float ang = atan(c.y, c.x) / 6.2831853 + 0.5;
  float t = u_time;
  float wob = sin(ang * 12.5663706 + t * 0.4) * 0.025
            + sin(t * 0.55) * 0.012;
  float phase = ang + wob + t * 0.03;
  vec3 col = finishSurfaceColor(phase, ang, t, 1.30);
  float ring = (1.0 - smoothstep(-0.5, 0.5, sd)) * smoothstep(-2.5, -1.5, sd);
  float dIn = max(-sd, 0.0);
  float wash = sd < -2.0 ? exp(-(dIn - 2.0) / 3.5) * 0.15 : 0.0;
  float alpha = clamp(ring + wash * (1.0 - ring), 0.0, 1.0);
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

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
        fragmentShader={BORDER_FRAGMENT_SHADER}
        onDraw={handleDraw}
        renderKey={radiusPx}
        uniformNames={BORDER_UNIFORMS}
      />
    </span>
  );
}
