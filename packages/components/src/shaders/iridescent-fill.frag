// ボタン等の小面積向け虹色塗りシェーダー（IridescentFill）。
// fBm ノイズは入れず中心からの角度グラデーションにし、u_dim で鮮やか・薄めを切り替える。
precision highp float;

// u_size: 描画バッファのピクセル単位のキャンバスサイズ。
uniform vec2 u_size;
// u_time: 経過秒数。静止表示時は固定値を渡す。
uniform float u_time;
// u_dim: 0.0 で通常表示、1.0 で白寄りの薄め表示。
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

  // 薄め表示では彩度を少し落としつつ白を 52% 混ぜる。
  float dlum = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 pale = mix(mix(col, vec3(dlum), 0.22), vec3(1.0), 0.52);
  col = mix(col, pale, u_dim);

  gl_FragColor = vec4(col, 1.0);
}
