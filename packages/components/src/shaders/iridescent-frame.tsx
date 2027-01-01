import { tv } from "tailwind-variants";
import {
  GLSL_FBM_NOISE,
  GLSL_HUE_WOBBLE_EXPR,
  GLSL_PALETTE_AND_TRIWAVE,
  STATIC_FRAME_TIME,
} from "./glsl-common";
import { ShaderCanvas, type ShaderFrameContext } from "./shader-canvas";

export interface IridescentFrameProps {
  animated?: boolean | undefined;
  className?: string | undefined;
}

const FRAME_UNIFORMS = ["u_size", "u_dpr", "u_time", "u_age"] as const;

const FRAME_FRAGMENT_SHADER = `
precision highp float;
uniform vec2 u_size;
uniform float u_dpr;
uniform float u_time;
uniform float u_age;
${GLSL_FBM_NOISE}
${GLSL_PALETTE_AND_TRIWAVE}
void main() {
  vec2 p = gl_FragCoord.xy / u_dpr;
  vec2 size = u_size;
  float dxl = p.x;
  float dxr = size.x - p.x;
  float dyb = p.y;
  float dyt = size.y - p.y;
  float d = min(min(dxl, dxr), min(dyb, dyt));

  // 下隅だけ端末の角丸 (半径 50px) に沿わせ、円弧の外側は黒で塗りつぶす。
  float cornerR = 50.0;
  float cornerS = -1.0;
  if (p.x < cornerR && p.y < cornerR) {
    vec2 cc = vec2(cornerR, cornerR);
    d = cornerR - length(p - cc);
    float th = atan(p.y - cc.y, p.x - cc.x);
    float th2 = th < 0.0 ? th + 6.2831853 : th;
    float f = clamp((th2 - 3.14159265) / 1.5707963, 0.0, 1.0);
    float per0 = 2.0 * (size.x + size.y);
    cornerS = mod((per0 - cornerR) + f * (2.0 * cornerR), per0);
  } else if (p.x > size.x - cornerR && p.y < cornerR) {
    vec2 cc = vec2(size.x - cornerR, cornerR);
    d = cornerR - length(p - cc);
    float th = atan(p.y - cc.y, p.x - cc.x);
    float th2 = th < 0.0 ? th + 6.2831853 : th;
    float f = clamp((th2 - 4.7123890) / 1.5707963, 0.0, 1.0);
    cornerS = (size.x - cornerR) + f * (2.0 * cornerR);
  }
  if (d < 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }

  // 入場カーブ: 0.4s ピーク保持の後、1.2s かけて定常揺らぎへ合流する。
  float decay = smoothstep(0.4, 1.6, u_age);
  float boost = 1.0 - decay;
  float xAge = clamp((u_age - 0.4) / 1.2, 0.0, 1.0);
  float swayInt = u_age <= 0.4 ? 0.0
    : (u_age >= 1.6 ? 0.5 * 1.2 + (u_age - 1.6)
                    : 1.2 * (xAge * xAge * xAge - 0.5 * xAge * xAge * xAge * xAge));
  float t = u_time - (u_age - swayInt);

  if (d > 30.0) { gl_FragColor = vec4(0.0); return; }

  float per = 2.0 * (size.x + size.y);
  float s;
  if (cornerS >= 0.0) { s = cornerS; }
  else if (d == dyb) { s = p.x; }
  else if (d == dxr) { s = size.x + p.y; }
  else if (d == dyt) { s = size.x + size.y + (size.x - p.x); }
  else { s = 2.0 * size.x + size.y + (size.y - p.y); }
  float s01 = per > 0.0 ? s / per : 0.0;

  float warpWave = sin(s01 * 18.8495559 - t * 0.25) * 0.7
                 + sin(s01 * 31.4159265 + t * 0.17 + 1.7) * 0.3;
  float dEff = max(d + warpWave * 1.1, 0.0);

  float core = exp(-dEff / 2.2);
  float wash = exp(-dEff / 4.5);

  float hueWob = ${GLSL_HUE_WOBBLE_EXPR};
  float phase = s01 + hueWob + t * 0.006;
  vec3 col = sampleTriad(phase);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = clamp(mix(vec3(lum), col, (1.30 + 0.30 * core) * (1.0 + 0.75 * boost)), 0.0, 1.0);

  float patch = 0.5 + 0.5 * sin(s01 * 12.5663706 + t * 0.21 + 0.6);
  float bright = 0.92 + 0.24 * patch;

  float e1 = pow(0.5 + 0.5 * cos((s01 - fract(t * 0.021)) * 6.2831853), 6.0);
  float e2 = pow(0.5 + 0.5 * cos((s01 + fract(t * 0.013) + 0.37) * 6.2831853), 9.0);
  float energy = clamp(e1 * 0.9 + e2 * 0.7, 0.0, 1.0);

  float alpha = clamp((core * (1.05 + 0.55 * boost) + wash * (0.28 + 0.08 * boost)) * bright, 0.0, 1.0);
  col = mix(col, vec3(1.0), energy * core * 0.38 * (1.0 - 0.7 * boost));
  alpha = clamp(alpha + energy * core * 0.12, 0.0, 1.0);

  gl_FragColor = vec4(col * alpha, alpha);
}
`;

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
        fragmentShader={FRAME_FRAGMENT_SHADER}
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
