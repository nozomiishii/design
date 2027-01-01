// 角丸ピル・ボックス枠用の虹色ボーダーシェーダー（IridescentBorder）。
// 角丸四角形の符号付き距離関数（SDF）で輪郭からの距離を求め、縁 2px と内側の淡い滲みだけを描く。
precision highp float;

// u_size: CSS ピクセル単位の要素サイズ。
uniform vec2 u_size;
// u_dpr: デバイスピクセル比。
uniform float u_dpr;
// u_time: 経過秒数。静止表示時は固定値を渡す。
uniform float u_time;
// u_radius: CSS ピクセル単位の角丸半径。負の値のときは短辺の半分にして完全なピル形にする。
uniform float u_radius;

#include "./palette.glsl"

void main() {
  // 以降の距離計算をすべて CSS ピクセル単位で揃える。
  vec2 p = gl_FragCoord.xy / u_dpr;
  vec2 halfSize = u_size * 0.5;
  float maxRadius = min(halfSize.x, halfSize.y);
  float radius = min(u_radius < 0.0 ? maxRadius : u_radius, maxRadius);

  // 角丸四角形の符号付き距離（sd）: 外側がプラス、輪郭上が 0.0、内側がマイナスになる。
  vec2 q = abs(p - halfSize) - (halfSize - vec2(radius));
  float sd = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - radius;

  // 中心からの角度に沿って虹色を配置する。
  vec2 c = p - halfSize;
  float ang = atan(c.y, c.x) / 6.2831853 + 0.5;
  float t = u_time;
  float wob = sin(ang * 12.5663706 + t * 0.4) * 0.025
            + sin(t * 0.55) * 0.012;
  float phase = ang + wob + t * 0.03;
  vec3 col = finishSurfaceColor(phase, ang, t, 1.30);

  // 輪郭のすぐ内側（sd = -2.0〜0.0）をアンチエイリアス付きで抜き、幅 2px の線を作る。
  float ring = (1.0 - smoothstep(-0.5, 0.5, sd)) * smoothstep(-2.5, -1.5, sd);
  // 線のさらに内側へ指数関数で減衰する淡いグローを足す。
  float dIn = max(-sd, 0.0);
  float wash = sd < -2.0 ? exp(-(dIn - 2.0) / 3.5) * 0.15 : 0.0;
  float alpha = clamp(ring + wash * (1.0 - ring), 0.0, 1.0);

  // ShaderCanvas の premultipliedAlpha: true に合わせ、RGB に alpha を掛けて出力する。
  gl_FragColor = vec4(col * alpha, alpha);
}
