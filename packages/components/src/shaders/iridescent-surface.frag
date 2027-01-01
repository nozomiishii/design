precision highp float;

uniform vec2 u_size;
uniform float u_dpr;
uniform float u_time;

#include "./fbm.glsl"
#include "./palette.glsl"

void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  vec2 c = uv - 0.5;
  float ang = atan(c.y, c.x) / 6.2831853 + 0.5;
  float r = length(c) * 2.0;
  float t = u_time;
  float wob = sin(ang * 12.5663706 + t * 0.4) * 0.025
            + sin(r * 4.0 - t * 0.55) * 0.02;
  vec2 p = gl_FragCoord.xy / u_dpr;
  float hueWob = hueWobble(p, t);
  float phase = ang + wob + hueWob + t * 0.03;
  vec3 col = finishSurfaceColor(phase, ang, t, 1.28);
  gl_FragColor = vec4(col, 1.0);
}
