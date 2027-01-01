// 時間とともに有機的にうねる色相ゆらぎを作るノイズ関数群。

// 2D 座標から 0.0〜1.0 の再現性のある疑似乱数を返す。
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// 整数格子ごとの乱数を 4 隅から滑らかに補間するバリューノイズ。
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  // エルミート補間を使い、格子点のつなぎ目で傾きを滑らかにする。
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// フラクタル・ブラウン運動（fBm）:
// 模様の細かさを約 2 倍・強さを半分にしながらノイズを 4 回重ね、自然な濃淡を作る。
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

// 大きさや移動速度・方向が異なる 3 層の fBm を足し合わせ、色相のゆらぎ量を返す。
// p は CSS ピクセル座標、t は経過秒数。
float hueWobble(vec2 p, float t) {
  return (fbm(p * 0.0042 + vec2(-t * 0.030, t * 0.021)) - 0.47) * 2.6
       + (fbm(p * 0.011 + vec2(t * 0.045, -t * 0.033)) - 0.47) * 1.2
       + (fbm(p * 0.0016 + vec2(t * 0.016, -t * 0.011)) - 0.47) * 0.9;
}
