// 2D フラグメントシェーダー描画の共通 React コンポーネント。
// キャンバス全体を覆う大きな三角形を 1 枚描き、ピクセルごとの色計算は渡された fragmentShader（.frag）で行う。
// WebGL の初期化・リサイズ・毎フレーム描画・省モーション停止・失敗時の代替 UI 表示をまとめて担う。
import { type ReactNode, useEffect, useRef, useState } from "react";
import { tv } from "tailwind-variants";
import fullscreenVertexShader from "./fullscreen.vert";

// 静止表示で使う固定時刻（秒）。
export const STATIC_FRAME_TIME = 2.4;

export interface ShaderCanvasProps {
  // 背景を透過させるか。true のときは乗算済みアルファ（RGB * alpha）で出力する前提になる。
  alpha?: boolean | undefined;
  // false にすると連続描画を止めて静止表示にする。VRT 撮影や省電力用途で使う。
  animated?: boolean | undefined;
  className?: string | undefined;
  // WebGL の初期化に失敗した、または描画中にコンテキストを失ったときに出す代替 UI。
  fallback: ReactNode;
  // vite-plugin-glsl 経由で読み込んだフラグメントシェーダーの GLSL 文字列。
  fragmentShader: string;
  // 毎フレーム呼ばれるコールバック。uniform 変数へ最新値を設定する。
  onDraw: (context: ShaderFrameContext) => void;
  // 静止表示中に uniform 入力が変わったとき、この値を変えると 1 フレームだけ再描画する。
  renderKey?: number | string | undefined;
  // シェーダー側で宣言している uniform 名の一覧。初期化時に GPU 上の場所をまとめて取得する。
  uniformNames: readonly string[];
}

export interface ShaderFrameContext {
  // 描画開始からの経過秒数。
  age: number;
  canvas: HTMLCanvasElement;
  // 実際に描画バッファへ適用したデバイスピクセル比（canvas.width / canvas.clientWidth）。
  dpr: number;
  gl: WebGLRenderingContext;
  // animated={false} または prefers-reduced-motion が有効なら true。
  isStatic: boolean;
  // uniformNames で指定した各 uniform の場所。未使用で最適化除去されたものは null になる。
  uniforms: Record<string, null | WebGLUniformLocation>;
}

// -1〜1 の正方形であるクリップ空間の表示領域をすっぽり覆う 1 枚の大きな三角形。
// 三角形 2 枚・6 頂点の四角形より頂点が少なく、対角線上で 2×2 ピクセル計算が重複するのも避けられる。
const FULLSCREEN_TRIANGLE = new Float32Array([-1, -1, 3, -1, -1, 3]);

const shaderCanvas = tv({
  base: "absolute inset-0 block size-full",
});

export function ShaderCanvas({
  alpha = false,
  animated = true,
  className,
  fallback,
  fragmentShader,
  onDraw,
  renderKey,
  uniformNames,
}: ShaderCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasGlFailed, setHasGlFailed] = useState(false);
  const isReducedMotion = useIsReducedMotion();
  const isStatic = !animated || isReducedMotion;
  const isStaticRef = useRef(isStatic);
  const onDrawRef = useRef(onDraw);
  const uniformNamesRef = useRef(uniformNames);
  const redrawOnceRef = useRef<(() => void) | null>(null);
  const syncPlaybackRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onDrawRef.current = onDraw;
  }, [onDraw]);

  useEffect(() => {
    uniformNamesRef.current = uniformNames;
  }, [uniformNames]);

  // animated や OS の省モーション設定が変わったら、WebGL コンテキストを作り直さず再生状態だけ切り替える。
  useEffect(() => {
    isStaticRef.current = isStatic;
    syncPlaybackRef.current?.();
  }, [isStatic]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    // WebGL コンテキストを取得する。2D 描画なので深度・ステンシル・アンチエイリアスは切って軽量化する。
    let gl: null | WebGLRenderingContext = null;

    try {
      gl = canvas.getContext("webgl", {
        alpha,
        antialias: false,
        depth: false,
        powerPreference: "low-power",
        ...(alpha && { premultipliedAlpha: true }),
        stencil: false,
      });
    } catch {
      gl = null;
    }

    if (!gl || gl.isContextLost()) {
      return scheduleGlFailure(setHasGlFailed);
    }

    // 頂点シェーダー・フラグメントシェーダーをコンパイルして 1 組の GPU プログラムへリンクする。
    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, fullscreenVertexShader);
    const fragShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);

    if (!vertexShader || !fragShader) {
      if (vertexShader) {
        gl.deleteShader(vertexShader);
      }

      if (fragShader) {
        gl.deleteShader(fragShader);
      }

      return scheduleGlFailure(setHasGlFailed);
    }

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragShader);

      return scheduleGlFailure(setHasGlFailed);
    }

    gl.useProgram(program);

    // キャンバスを覆う三角形の 3 頂点を GPU バッファへ送り、fullscreen.vert の a_pos 属性へ結び付ける。
    const positionLocation = gl.getAttribLocation(program, "a_pos");

    if (positionLocation < 0) {
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragShader);

      return scheduleGlFailure(setHasGlFailed);
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, FULLSCREEN_TRIANGLE, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    // 毎フレームの探索を避けるため、uniform 変数の場所を初期化時に一度だけ取得しておく。
    const uniforms: Record<string, null | WebGLUniformLocation> = {};

    for (const name of uniformNamesRef.current) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }

    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, alpha ? 0 : 1);

    const startTime = performance.now();
    let frameId = 0;
    let isStopped = false;
    let hasDrawnNonEmpty = false;

    // CSS ピクセルの見た目サイズに最大 2 倍のデバイスピクセル比を掛けて描画バッファ解像度を同期する。
    const didResizeCanvas = (): boolean => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (!width || !height) {
        return false;
      }

      const dpr = Math.min(devicePixelRatio || 1, 2);
      const bufferWidth = Math.max(1, Math.round(width * dpr));
      const bufferHeight = Math.max(1, Math.round(height * dpr));
      const didResize = canvas.width !== bufferWidth || canvas.height !== bufferHeight;

      if (didResize) {
        canvas.width = bufferWidth;
        canvas.height = bufferHeight;
      }

      gl.viewport(0, 0, bufferWidth, bufferHeight);

      return didResize;
    };

    // 1 フレーム描画: キャンバスを消去 → onDraw で uniform を更新 → 三角形 1 枚を描画。
    const drawSingleFrame = (now: number) => {
      if (isStopped || !canvas.clientWidth || !canvas.clientHeight) {
        return;
      }

      didResizeCanvas();
      const age = (now - startTime) / 1000;
      const dpr = canvas.width / canvas.clientWidth;

      gl.clear(gl.COLOR_BUFFER_BIT);
      onDrawRef.current({
        age,
        canvas,
        dpr,
        gl,
        isStatic: isStaticRef.current,
        uniforms,
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      hasDrawnNonEmpty = true;
    };

    // 毎フレーム描画ループ。静止表示中やタブ非表示のときは次のフレームを予約しない。
    const renderLoop = (now: number) => {
      frameId = 0;
      drawSingleFrame(now);

      if (!isStopped && !isStaticRef.current && !document.hidden) {
        frameId = requestAnimationFrame(renderLoop);
      }
    };

    const scheduleSingleDraw = () => {
      if (isStopped || !isStaticRef.current) {
        return;
      }

      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(drawSingleFrame);
    };

    const syncPlayback = () => {
      if (isStopped) {
        return;
      }

      cancelAnimationFrame(frameId);
      frameId = 0;

      if (isStaticRef.current) {
        frameId = requestAnimationFrame(drawSingleFrame);
      } else if (!document.hidden) {
        frameId = requestAnimationFrame(renderLoop);
      }
    };

    redrawOnceRef.current = scheduleSingleDraw;
    syncPlaybackRef.current = syncPlayback;

    didResizeCanvas();
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            const didResize = didResizeCanvas();

            if (isStaticRef.current && (didResize || !hasDrawnNonEmpty)) {
              scheduleSingleDraw();
            }
          });
    resizeObserver?.observe(canvas);

    syncPlayback();

    // タブが非表示になったら描画を止め、戻ったときに再開してバッテリー消費を抑える。
    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      } else if (!isStopped && !isStaticRef.current) {
        cancelAnimationFrame(frameId);
        frameId = requestAnimationFrame(renderLoop);
      }
    };

    // GPU リセット等でコンテキストが失われたら代替 UI へ切り替える。
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setHasGlFailed(true);
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    canvas.addEventListener("webglcontextlost", onContextLost);

    return () => {
      isStopped = true;
      redrawOnceRef.current = null;
      syncPlaybackRef.current = null;
      cancelAnimationFrame(frameId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      resizeObserver?.disconnect();
      // 同じ canvas で effect が再実行される場合（StrictMode 等）に備え、
      // コンテキスト自体は喪失させずバッファ・プログラム・シェーダーだけ解放する。
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragShader);
    };
  }, [alpha, fragmentShader]);

  // 静止表示中に renderKey が変わったとき、1 フレーム再描画して uniform 入力の変化を反映する。
  useEffect(() => {
    redrawOnceRef.current?.();
  }, [renderKey]);

  if (hasGlFailed) {
    return fallback;
  }

  // alpha 属性は既存 WebGL コンテキスト上で変更できないため、切り替わったときだけ canvas を作り直す。
  return (
    <canvas
      aria-hidden="true"
      className={shaderCanvas({ className })}
      key={alpha ? "alpha" : "opaque"}
      ref={canvasRef}
    />
  );
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): null | WebGLShader {
  const shader = gl.createShader(type);

  if (!shader) {
    return null;
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);

    return null;
  }

  return shader;
}

function isReducedMotionPreferred(): boolean {
  try {
    return (
      typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
}

function scheduleGlFailure(onFail: (isFailed: boolean) => void): () => void {
  const timer = setTimeout(() => {
    onFail(true);
  }, 0);

  return () => {
    clearTimeout(timer);
  };
}

function useIsReducedMotion(): boolean {
  const [isReducedMotion, setIsReducedMotion] = useState(isReducedMotionPreferred);

  useEffect(() => {
    if (typeof matchMedia !== "function") {
      return;
    }

    const mediaQuery = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => {
      setIsReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", onChange);

    return () => {
      mediaQuery.removeEventListener("change", onChange);
    };
  }, []);

  return isReducedMotion;
}
