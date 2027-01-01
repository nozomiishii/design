import { tv } from "tailwind-variants";
import {
  GLSL_FBM_NOISE,
  GLSL_HUE_WOBBLE_EXPR,
  GLSL_PALETTE_AND_TRIWAVE,
  STATIC_FRAME_TIME,
} from "./glsl-common";
import { ShaderCanvas, type ShaderFrameContext } from "./shader-canvas";

export interface IridescentSurfaceProps {
  animated?: boolean | undefined;
  className?: string | undefined;
}

const SURFACE_UNIFORMS = ["u_size", "u_dpr", "u_time"] as const;

const SURFACE_FRAGMENT_SHADER = `
precision highp float;
uniform vec2 u_size;
uniform float u_dpr;
uniform float u_time;
${GLSL_PALETTE_AND_TRIWAVE}
${GLSL_FBM_NOISE}
void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  vec2 c = uv - 0.5;
  float ang = atan(c.y, c.x) / 6.2831853 + 0.5;
  float r = length(c) * 2.0;
  float t = u_time;
  float wob = sin(ang * 12.5663706 + t * 0.4) * 0.025
            + sin(r * 4.0 - t * 0.55) * 0.02;
  vec2 p = gl_FragCoord.xy / u_dpr;
  float hueWob = ${GLSL_HUE_WOBBLE_EXPR};
  float phase = ang + wob + hueWob + t * 0.03;
  vec3 col = finishSurfaceColor(phase, ang, t, 1.28);
  gl_FragColor = vec4(col, 1.0);
}
`;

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
      fragmentShader={SURFACE_FRAGMENT_SHADER}
      onDraw={drawSurface}
      uniformNames={SURFACE_UNIFORMS}
    />
  );
}

function drawSurface({ age, canvas, dpr, gl, isStatic, uniforms }: ShaderFrameContext): void {
  gl.uniform2f(uniforms.u_size ?? null, canvas.width, canvas.height);
  gl.uniform1f(uniforms.u_dpr ?? null, dpr);
  gl.uniform1f(uniforms.u_time ?? null, isStatic ? STATIC_FRAME_TIME : age);
}
