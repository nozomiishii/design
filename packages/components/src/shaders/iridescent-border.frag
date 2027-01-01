precision highp float;

uniform vec2 u_size;
uniform float u_dpr;
uniform float u_time;
uniform float u_radius;

#include "./palette.glsl"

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
