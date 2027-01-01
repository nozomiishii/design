import { type ReactNode, useEffect, useRef, useState } from "react";
import { tv } from "tailwind-variants";
import fullscreenVertexShader from "./fullscreen.vert";

export const STATIC_FRAME_TIME = 2.4;

export interface ShaderCanvasProps {
  alpha?: boolean | undefined;
  animated?: boolean | undefined;
  className?: string | undefined;
  fallback: ReactNode;
  fragmentShader: string;
  onDraw: (context: ShaderFrameContext) => void;
  renderKey?: number | string | undefined;
  uniformNames: readonly string[];
}

export interface ShaderFrameContext {
  age: number;
  canvas: HTMLCanvasElement;
  dpr: number;
  gl: WebGLRenderingContext;
  isStatic: boolean;
  uniforms: Record<string, null | WebGLUniformLocation>;
}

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

  useEffect(() => {
    isStaticRef.current = isStatic;
    syncPlaybackRef.current?.();
  }, [isStatic]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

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

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      } else if (!isStopped && !isStaticRef.current) {
        cancelAnimationFrame(frameId);
        frameId = requestAnimationFrame(renderLoop);
      }
    };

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
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragShader);
    };
  }, [alpha, fragmentShader]);

  // 静止表示中でも uniform 入力の変化（活性/非活性・角丸変更等）を即時反映する
  useEffect(() => {
    redrawOnceRef.current?.();
  }, [renderKey]);

  if (hasGlFailed) {
    return fallback;
  }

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
