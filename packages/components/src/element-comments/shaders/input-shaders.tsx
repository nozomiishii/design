import { useCallback, useEffect, useRef } from "react";
import { ShaderCanvas, type ShaderFrameContext, STATIC_FRAME_TIME } from "../../shaders";
import sendFragmentShader from "./comment-send.frag";
import pillBorderFragmentShader from "./pill-border.frag";

const SEND_UNIFORMS = ["u_size", "u_time", "u_dim"] as const;
const PILL_BORDER_UNIFORMS = ["u_size", "u_dpr", "u_time", "u_radius"] as const;

export function CommentSendShader({
  animated = true,
  isPale = false,
}: {
  animated?: boolean;
  isPale?: boolean;
}) {
  const isPaleRef = useRef(isPale);

  useEffect(() => {
    isPaleRef.current = isPale;
  }, [isPale]);

  const handleDraw = useCallback(({ age, canvas, gl, isStatic, uniforms }: ShaderFrameContext) => {
    gl.uniform2f(uniforms.u_size ?? null, canvas.width, canvas.height);
    gl.uniform1f(uniforms.u_time ?? null, isStatic ? STATIC_FRAME_TIME : age);
    gl.uniform1f(uniforms.u_dim ?? null, isPaleRef.current ? 1 : 0);
  }, []);

  const fallback = (
    <span aria-hidden="true" className="absolute inset-0 block overflow-hidden rounded-full">
      <span
        className="absolute inset-0 block iridescent-surface-fallback rounded-full"
        data-animated={animated ? "true" : "false"}
        style={isPale ? { filter: "saturate(0.86) brightness(1.16)" } : undefined}
      />
      {isPale ? <span className="absolute inset-0 block rounded-full bg-white opacity-52" /> : null}
    </span>
  );

  return (
    <ShaderCanvas
      animated={animated}
      className="rounded-full"
      fallback={fallback}
      fragmentShader={sendFragmentShader}
      onDraw={handleDraw}
      renderKey={isPale ? 1 : 0}
      uniformNames={SEND_UNIFORMS}
    />
  );
}

export function PillShaderBorder({
  animated = true,
  isMultiline,
  radiusPx,
}: {
  animated?: boolean;
  isMultiline: boolean;
  radiusPx: number;
}) {
  const radiusRef = useRef(radiusPx);

  useEffect(() => {
    radiusRef.current = radiusPx;
  }, [radiusPx]);

  const handleDraw = useCallback(
    ({ age, canvas, dpr, gl, isStatic, uniforms }: ShaderFrameContext) => {
      gl.uniform2f(uniforms.u_size ?? null, canvas.clientWidth, canvas.clientHeight);
      gl.uniform1f(uniforms.u_dpr ?? null, dpr);
      gl.uniform1f(uniforms.u_time ?? null, isStatic ? STATIC_FRAME_TIME : age);
      gl.uniform1f(uniforms.u_radius ?? null, radiusRef.current);
    },
    [],
  );

  const fallbackRadiusClass = isMultiline ? "rounded-3xl" : "rounded-full";
  const fallback = (
    <span
      aria-hidden="true"
      className={`block size-full ec-iridescent-ring-fallback border-2 ${fallbackRadiusClass}`}
      data-animated={animated ? "true" : "false"}
    />
  );

  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 block">
      <ShaderCanvas
        alpha
        animated={animated}
        fallback={fallback}
        fragmentShader={pillBorderFragmentShader}
        onDraw={handleDraw}
        renderKey={radiusPx}
        uniformNames={PILL_BORDER_UNIFORMS}
      />
    </span>
  );
}
