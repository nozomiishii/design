export const STATIC_FRAME_TIME = 2.4;

export const FULLSCREEN_VERTEX_SHADER = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

export const GLSL_PALETTE_AND_TRIWAVE = `
vec3 palette(float t) {
  vec3 c0 = vec3(0.220, 0.741, 0.973);
  vec3 c1 = vec3(0.506, 0.549, 0.973);
  vec3 c2 = vec3(0.753, 0.518, 0.988);
  vec3 c3 = vec3(0.957, 0.447, 0.714);
  vec3 c4 = vec3(0.984, 0.443, 0.522);
  vec3 c5 = vec3(0.984, 0.749, 0.141);
  float x = clamp(t, 0.0, 1.0) * 5.0;
  vec3 col = c0;
  col = mix(col, c1, smoothstep(0.0, 1.0, x));
  col = mix(col, c2, smoothstep(1.0, 2.0, x));
  col = mix(col, c3, smoothstep(2.0, 3.0, x));
  col = mix(col, c4, smoothstep(3.0, 4.0, x));
  col = mix(col, c5, smoothstep(4.0, 5.0, x));
  return col;
}
float triwave(float ph) {
  return 1.0 - abs(1.0 - 2.0 * fract(ph));
}
vec3 sampleTriad(float phase) {
  return palette(triwave(phase)) * 0.6
       + palette(triwave(phase + 0.3333)) * 0.2
       + palette(triwave(phase + 0.6667)) * 0.2;
}
vec3 finishSurfaceColor(float phase, float ang, float t, float saturation) {
  vec3 col = sampleTriad(phase);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = clamp(mix(vec3(lum), col, saturation), 0.0, 1.0);
  float energy = pow(0.5 + 0.5 * cos((ang - fract(t * 0.021)) * 6.2831853), 6.0);
  col = mix(col, vec3(1.0), energy * 0.14);
  return clamp(col * 1.08 + vec3(0.09), 0.0, 1.0);
}
`;

export const GLSL_FBM_NOISE = `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p = p * 2.03 + vec2(19.7, 7.3);
    amp *= 0.5;
  }
  return v;
}
`;

export const GLSL_HUE_WOBBLE_EXPR = `
  (fbm(p * 0.0042 + vec2(-t * 0.030, t * 0.021)) - 0.47) * 2.6
  + (fbm(p * 0.011 + vec2(t * 0.045, -t * 0.033)) - 0.47) * 1.2
  + (fbm(p * 0.0016 + vec2(t * 0.016, -t * 0.011)) - 0.47) * 0.9
`;
