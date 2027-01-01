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

float hueWobble(vec2 p, float t) {
  return (fbm(p * 0.0042 + vec2(-t * 0.030, t * 0.021)) - 0.47) * 2.6
       + (fbm(p * 0.011 + vec2(t * 0.045, -t * 0.033)) - 0.47) * 1.2
       + (fbm(p * 0.0016 + vec2(t * 0.016, -t * 0.011)) - 0.47) * 0.9;
}
