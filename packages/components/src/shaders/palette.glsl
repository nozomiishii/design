// 虹色エフェクト共通の配色・色仕上げ関数群。

// 0.0〜1.0 の値 t を 6 色（水色・青紫・紫・ピンク・コーラル・黄）の間で滑らかに補間する。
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

// 任意の位相 ph を 0.0→1.0→0.0 を往復する三角波へ折り返す。
// 0.0 と 1.0 のつなぎ目で色が急変しないよう滑らかにつなぐために使う。
float triwave(float ph) {
  return 1.0 - abs(1.0 - 2.0 * fract(ph));
}

// 位相を 1/3 周期ずつずらした 3 色を混ぜ、単調になりにくい深みのある色を作る。
vec3 sampleTriad(float phase) {
  return palette(triwave(phase)) * 0.6
       + palette(triwave(phase + 0.3333)) * 0.2
       + palette(triwave(phase + 0.6667)) * 0.2;
}

// 抽出した色に彩度調整・周回する白いハイライト・明るさの底上げをまとめて適用する。
vec3 finishSurfaceColor(float phase, float ang, float t, float saturation) {
  vec3 col = sampleTriad(phase);
  // グレースケールの輝度を基準に彩度を調整する。saturation が 1.0 より大きいと鮮やかに、小さいと淡くなる。
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = clamp(mix(vec3(lum), col, saturation), 0.0, 1.0);
  // 角度方向にゆっくり回る細い光の筋を混ぜる。
  // cos を 0.0〜1.0 へ移してから 6 乗し、1 周に 1 つだけ鋭いピークを作る。
  float energy = pow(0.5 + 0.5 * cos((ang - fract(t * 0.021)) * 6.2831853), 6.0);
  col = mix(col, vec3(1.0), energy * 0.14);
  return clamp(col * 1.08 + vec3(0.09), 0.0, 1.0);
}
