// 面塗り用の虹色シェーダー（IridescentSurface）。
// 中心からの角度グラデーションに fBm ノイズのうねりを加え、全面を不透明で塗る。
precision highp float;

// u_size: 描画バッファのピクセル単位のキャンバスサイズ。
uniform vec2 u_size;
// u_dpr: デバイスピクセル比。描画バッファ座標から CSS ピクセルへの換算に使う。
uniform float u_dpr;
// u_time: 経過秒数。静止表示時は固定値を渡す。
uniform float u_time;

#include "./fbm.glsl"
#include "./palette.glsl"

void main() {
  // gl_FragCoord.xy は左下原点の描画バッファ座標。u_size で割って 0.0〜1.0 の UV 座標にする。
  vec2 uv = gl_FragCoord.xy / u_size;
  vec2 c = uv - 0.5;
  // 中心からの角度を 0.0〜1.0 へ正規化し、距離 r も求める。
  float ang = atan(c.y, c.x) / 6.2831853 + 0.5;
  float r = length(c) * 2.0;
  float t = u_time;

  // 角度方向と放射方向の小さな波打ちに、CSS ピクセル基準の大きなノイズゆらぎを足す。
  float wob = sin(ang * 12.5663706 + t * 0.4) * 0.025
            + sin(r * 4.0 - t * 0.55) * 0.02;
  vec2 p = gl_FragCoord.xy / u_dpr;
  float hueWob = hueWobble(p, t);

  float phase = ang + wob + hueWob + t * 0.03;
  vec3 col = finishSurfaceColor(phase, ang, t, 1.28);
  gl_FragColor = vec4(col, 1.0);
}
