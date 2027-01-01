precision highp float;

uniform vec2 u_size;
uniform float u_time;
uniform float u_dim;

#include "./palette.glsl"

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
