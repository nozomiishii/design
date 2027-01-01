// 画面四辺に沿った虹色グロー枠シェーダー（IridescentFrame）。
// 端からの距離 d に応じて芯の光と広がりを描き、端から 30px より内側は透明のまま抜く。
precision highp float;

// u_size: CSS ピクセル単位のフレームサイズ。
uniform vec2 u_size;
// u_dpr: デバイスピクセル比。
uniform float u_dpr;
// u_time: 経過秒数。静止表示時は固定値を渡す。
uniform float u_time;
// u_age: 表示開始からの経過秒数。入場直後の強調演出に使い、静止表示時は減衰後の 10.0 を渡す。
uniform float u_age;

#include "./fbm.glsl"
#include "./palette.glsl"

void main() {
  vec2 p = gl_FragCoord.xy / u_dpr;
  vec2 size = u_size;

  // 4 辺（左・右・下・上）からの距離の最小値を求める。WebGL は左下原点になる。
  float dxl = p.x;
  float dxr = size.x - p.x;
  float dyb = p.y;
  float dyt = size.y - p.y;
  float d = min(min(dxl, dxr), min(dyb, dyt));

  // 下隅だけ半径 50px の端末の角丸に沿わせ、円弧の外側は黒で塗りつぶす。
  float cornerR = 50.0;
  float cornerS = -1.0;
  if (p.x < cornerR && p.y < cornerR) {
    vec2 cc = vec2(cornerR, cornerR);
    d = cornerR - length(p - cc);
    float th = atan(p.y - cc.y, p.x - cc.x);
    float th2 = th < 0.0 ? th + 6.2831853 : th;
    float f = clamp((th2 - 3.14159265) / 1.5707963, 0.0, 1.0);
    float per0 = 2.0 * (size.x + size.y);
    cornerS = mod((per0 - cornerR) + f * (2.0 * cornerR), per0);
  } else if (p.x > size.x - cornerR && p.y < cornerR) {
    vec2 cc = vec2(size.x - cornerR, cornerR);
    d = cornerR - length(p - cc);
    float th = atan(p.y - cc.y, p.x - cc.x);
    float th2 = th < 0.0 ? th + 6.2831853 : th;
    float f = clamp((th2 - 4.7123890) / 1.5707963, 0.0, 1.0);
    cornerS = (size.x - cornerR) + f * (2.0 * cornerR);
  }
  if (d < 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }

  // 入場カーブ: 表示直後 0.4s は動きを止めつつ彩度・不透明度を高く保つ。
  // その後 1.2s かけて decay を 0→1 へ上げ、decay の積分である swayInt で動きの速さを 0→1 へ滑らかに立ち上げる。
  float decay = smoothstep(0.4, 1.6, u_age);
  float boost = 1.0 - decay;
  float xAge = clamp((u_age - 0.4) / 1.2, 0.0, 1.0);
  float swayInt = u_age <= 0.4 ? 0.0
    : (u_age >= 1.6 ? 0.5 * 1.2 + (u_age - 1.6)
                    : 1.2 * (xAge * xAge * xAge - 0.5 * xAge * xAge * xAge * xAge));
  float t = u_time - (u_age - swayInt);

  // 端から 30px より内側は光が届かないため、早期リターンして計算を省く。
  if (d > 30.0) { gl_FragColor = vec4(0.0); return; }

  // フレーム外周に沿った 0.0〜1.0 の周回位置 s01 を計算し、虹色を途切れなく巡らせる。
  float per = 2.0 * (size.x + size.y);
  float s;
  if (cornerS >= 0.0) { s = cornerS; }
  else if (d == dyb) { s = p.x; }
  else if (d == dxr) { s = size.x + p.y; }
  else if (d == dyt) { s = size.x + size.y + (size.x - p.x); }
  else { s = 2.0 * size.x + size.y + (size.y - p.y); }
  float s01 = per > 0.0 ? s / per : 0.0;

  // 端からの距離に波打ちを足し、細く強い芯（core）と柔らかい広がり（wash）を指数減衰で作る。
  float warpWave = sin(s01 * 18.8495559 - t * 0.25) * 0.7
                 + sin(s01 * 31.4159265 + t * 0.17 + 1.7) * 0.3;
  float dEff = max(d + warpWave * 1.1, 0.0);
  float core = exp(-dEff / 2.2);
  float wash = exp(-dEff / 4.5);

  // 外周位置と fBm ノイズから色を決め、彩度ブーストを掛ける。
  float hueWob = hueWobble(p, t);
  float phase = s01 + hueWob + t * 0.006;
  vec3 col = sampleTriad(phase);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = clamp(mix(vec3(lum), col, (1.30 + 0.30 * core) * (1.0 + 0.75 * boost)), 0.0, 1.0);

  // 外周に沿った緩やかな不透明度のうねりと、互いに逆向きに走る 2 本の白い光沢（energy）を合成する。
  float patch = 0.5 + 0.5 * sin(s01 * 12.5663706 + t * 0.21 + 0.6);
  float bright = 0.92 + 0.24 * patch;
  float e1 = pow(0.5 + 0.5 * cos((s01 - fract(t * 0.021)) * 6.2831853), 6.0);
  float e2 = pow(0.5 + 0.5 * cos((s01 + fract(t * 0.013) + 0.37) * 6.2831853), 9.0);
  float energy = clamp(e1 * 0.9 + e2 * 0.7, 0.0, 1.0);

  float alpha = clamp((core * (1.05 + 0.55 * boost) + wash * (0.28 + 0.08 * boost)) * bright, 0.0, 1.0);
  // 入場直後は boost が高いため白い光沢を抑え、色の鮮やかさを優先する。
  col = mix(col, vec3(1.0), energy * core * 0.38 * (1.0 - 0.7 * boost));
  alpha = clamp(alpha + energy * core * 0.12, 0.0, 1.0);

  // premultipliedAlpha: true に合わせ、RGB に alpha を掛けて出力する。
  gl_FragColor = vec4(col * alpha, alpha);
}
