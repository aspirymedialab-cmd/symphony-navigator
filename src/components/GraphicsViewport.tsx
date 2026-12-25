import React, { useEffect, useRef, useState } from 'react';
import {
  BACKEND_LABELS,
  HostPlatform,
  NativeBackendType,
  resolveBackendForPlatform,
} from '../engine/gal/types';

export type ViewportSceneMode = 0 | 1 | 2;

export interface GraphicsViewportProps {
  platform: HostPlatform;
  backend?: NativeBackendType;
  sceneMode: ViewportSceneMode;
  wireframe?: boolean;
  playing?: boolean;
  heightClass?: string;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
  onFrameSample?: (info: { timeSec: number; fps: number; renderer: 'WebGL2' | 'Canvas2D' }) => void;
}

const BACKEND_INDEX: Record<NativeBackendType, number> = {
  vulkan: 0,
  metal: 1,
  directx12: 2,
  opengl: 3,
  opencl: 4,
  orochi: 5,
  rtxkit: 6,
};

const BACKEND_SURFACE: Record<NativeBackendType, string> = {
  vulkan: 'VkSwapchainKHR',
  metal: 'CAMetalLayer',
  directx12: 'IDXGISwapChain4',
  opengl: 'GLFramebuffer',
  opencl: 'cl_mem Image2D',
  orochi: 'oroDeviceptr (HIP/CUDA)',
  rtxkit: 'NRD REBLUR Output',
};

const BACKEND_2D_STROKE: Record<NativeBackendType, string> = {
  vulkan: '#38bdf8',
  metal: '#2dd4bf',
  directx12: '#34d399',
  opengl: '#818cf8',
  opencl: '#fb923c',
  orochi: '#f43f5e',
  rtxkit: '#76b900',
};

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform float u_mode;
uniform float u_backend; // 0=vulkan, 1=metal, 2=directx12, 3=opengl, 4=opencl
uniform float u_wire;
out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdOcta(vec3 p, float s) {
  p = abs(p);
  return (p.x + p.y + p.z - s) * 0.57735027;
}

float mapScene(vec3 p, float t, float mode) {
  p.xz *= rot(t * 0.45);
  p.xy *= rot(t * 0.25);
  if (mode < 0.5) {
    float wave = sin(p.x * 2.2 + t * 1.4) * cos(p.z * 2.2 - t * 1.1) * 0.14;
    float shell = sdOcta(p, 1.05) + wave * 0.35;
    float inner = sdBox(p, vec3(0.62));
    return mix(shell, inner, 0.32);
  } else if (mode < 1.5) {
    float ring = length(vec2(length(p.xz) - 0.85, p.y)) - 0.22;
    vec3 q = p;
    q.yz *= rot(t * 0.7);
    float core = sdOcta(q, 0.55);
    return min(ring, core);
  }
  vec3 q = p;
  q.xz *= rot(p.y * 0.9 + t * 0.3);
  return sdBox(q, vec3(0.72, 0.72, 0.72)) - 0.08;
}

vec3 calcNormal(vec3 p, float t, float mode) {
  vec2 e = vec2(0.0025, -0.0025);
  return normalize(
    e.xyy * mapScene(p + e.xyy, t, mode) +
    e.yyx * mapScene(p + e.yyx, t, mode) +
    e.yxy * mapScene(p + e.yxy, t, mode) +
    e.xxx * mapScene(p + e.xxx, t, mode)
  );
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);

  vec3 accentA = vec3(0.0, 0.47, 0.83);   // Vulkan cobalt
  vec3 accentB = vec3(0.72, 0.18, 0.18);  // Vulkan crimson
  if (u_backend > 0.5 && u_backend < 1.5) {
    accentA = vec3(0.06, 0.52, 0.48);     // Metal teal
    accentB = vec3(0.22, 0.68, 0.65);
  } else if (u_backend >= 1.5 && u_backend < 2.5) {
    accentA = vec3(0.07, 0.58, 0.42);     // DirectX 12 emerald
    accentB = vec3(0.14, 0.44, 0.68);
  } else if (u_backend >= 2.5 && u_backend < 3.5) {
    accentA = vec3(0.29, 0.36, 0.82);     // OpenGL indigo
    accentB = vec3(0.18, 0.56, 0.78);
  } else if (u_backend >= 3.5 && u_backend < 4.5) {
    accentA = vec3(0.82, 0.42, 0.14);     // OpenCL copper
    accentB = vec3(0.90, 0.62, 0.20);
  } else if (u_backend >= 4.5 && u_backend < 5.5) {
    accentA = vec3(0.82, 0.15, 0.24);     // AMD Orochi crimson
    accentB = vec3(0.95, 0.42, 0.18);
  } else if (u_backend >= 5.5) {
    accentA = vec3(0.46, 0.73, 0.00);     // NVIDIA RTX Kit green
    accentB = vec3(0.18, 0.56, 0.28);
  }

  vec3 ro = vec3(0.0, 0.0, 3.05);
  vec3 rd = normalize(vec3(uv, -1.65));

  float grad = smoothstep(-0.7, 0.9, uv.y);
  vec3 bg = mix(vec3(0.045, 0.075, 0.125), vec3(0.085, 0.135, 0.215), grad);
  vec2 gridUv = fract(v_uv * vec2(16.0, 9.0));
  float gridLine = (step(gridUv.x, 0.015) + step(gridUv.y, 0.015)) * 0.045;
  bg += vec3(gridLine);

  float dTotal = 0.0;
  bool hit = false;
  vec3 p;
  for (int i = 0; i < 64; i++) {
    p = ro + rd * dTotal;
    float d = mapScene(p, u_time, u_mode);
    if (d < 0.0025) {
      hit = true;
      break;
    }
    if (dTotal > 8.0) break;
    dTotal += d;
  }

  vec3 col = bg;
  if (hit) {
    vec3 n = calcNormal(p, u_time, u_mode);
    vec3 l1 = normalize(vec3(2.2, 2.6, 2.0));
    vec3 l2 = normalize(vec3(-2.4, -1.0, 1.5));
    float diff1 = max(dot(n, l1), 0.0);
    float diff2 = max(dot(n, l2), 0.0);
    float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    vec3 halfV = normalize(l1 - rd);
    float spec = pow(max(dot(n, halfV), 0.0), 42.0);

    vec3 surface = mix(vec3(0.11, 0.16, 0.24), accentA, diff1 * 0.78);
    surface += accentB * diff2 * 0.32;
    surface += vec3(0.92, 0.96, 1.0) * spec * 0.55;
    surface += accentA * fres * 0.55;

    if (u_wire > 0.5) {
      vec3 g = abs(fract(p * 6.5 - 0.5) - 0.5) / 0.06;
      float edge = 1.0 - clamp(min(g.x, min(g.y, g.z)), 0.0, 1.0);
      col = mix(bg * 1.15, mix(accentA, vec3(0.95), 0.45), edge * 0.9 + fres * 0.35);
    } else {
      col = surface;
    }
  }

  col += (hash(gl_FragCoord.xy + u_time) - 0.5) * 0.006;
  outColor = vec4(col, 1.0);
}`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const GraphicsViewport: React.FC<GraphicsViewportProps> = ({
  platform,
  backend: backendProp,
  sceneMode,
  wireframe = false,
  playing = true,
  heightClass = 'h-72',
  onCanvasReady,
  onFrameSample,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendererKind, setRendererKind] = useState<'WebGL2' | 'Canvas2D'>('WebGL2');
  const activeBackend: NativeBackendType = backendProp ?? resolveBackendForPlatform(platform);

  const propsRef = useRef({ sceneMode, wireframe, playing, activeBackend, onFrameSample });
  propsRef.current = { sceneMode, wireframe, playing, activeBackend, onFrameSample };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onCanvasReady?.(canvas);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let timeSec = 0.85;
    let lastTs = performance.now();
    let sampleAcc = 0;
    let frameCount = 0;

    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
    } catch {
      gl = null;
    }

    if (gl) {
      setRendererKind('WebGL2');
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      const prog = gl.createProgram();

      if (vs && fs && prog) {
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        gl.useProgram(prog);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 3, -1, -1, 3]),
          gl.STATIC_DRAW
        );
        const locPos = gl.getAttribLocation(prog, 'a_pos');
        gl.enableVertexAttribArray(locPos);
        gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

        const uTime = gl.getUniformLocation(prog, 'u_time');
        const uRes = gl.getUniformLocation(prog, 'u_res');
        const uMode = gl.getUniformLocation(prog, 'u_mode');
        const uBackend = gl.getUniformLocation(prog, 'u_backend');
        const uWire = gl.getUniformLocation(prog, 'u_wire');

        const drawWebGL = (ts: number) => {
          const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
          lastTs = ts;
          if (propsRef.current.playing && !reducedMotion) {
            timeSec += dt;
          }

          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const cw = Math.max(2, Math.floor(canvas.clientWidth * dpr));
          const ch = Math.max(2, Math.floor(canvas.clientHeight * dpr));
          if (canvas.width !== cw || canvas.height !== ch) {
            canvas.width = cw;
            canvas.height = ch;
          }

          if (!gl) return;
          gl.viewport(0, 0, cw, ch);
          gl.uniform1f(uTime, timeSec);
          gl.uniform2f(uRes, cw, ch);
          gl.uniform1f(uMode, propsRef.current.sceneMode);
          gl.uniform1f(uBackend, BACKEND_INDEX[propsRef.current.activeBackend]);
          gl.uniform1f(uWire, propsRef.current.wireframe ? 1.0 : 0.0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);

          sampleAcc += dt;
          frameCount += 1;
          if (sampleAcc >= 0.45) {
            propsRef.current.onFrameSample?.({
              timeSec,
              fps: Math.round(frameCount / sampleAcc),
              renderer: 'WebGL2',
            });
            sampleAcc = 0;
            frameCount = 0;
          }

          rafId = requestAnimationFrame(drawWebGL);
        };

        rafId = requestAnimationFrame(drawWebGL);

        return () => {
          cancelAnimationFrame(rafId);
          gl?.deleteProgram(prog);
          gl?.deleteShader(vs);
          gl?.deleteShader(fs);
          gl?.deleteBuffer(buf);
          onCanvasReady?.(null);
        };
      }
    }

    setRendererKind('Canvas2D');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw2D = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      if (propsRef.current.playing && !reducedMotion) {
        timeSec += dt;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(2, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0b1320');
      bg.addColorStop(1, '#152236');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) * 0.28;
      const strokeColor = BACKEND_2D_STROKE[propsRef.current.activeBackend];

      const pts: Array<[number, number, number]> = [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
        [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
      ];
      const edges: Array<[number, number]> = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];

      const ca = Math.cos(timeSec * 0.55);
      const sa = Math.sin(timeSec * 0.55);
      const cb = Math.cos(timeSec * 0.35);
      const sb = Math.sin(timeSec * 0.35);

      const projected = pts.map(([x, y, z]) => {
        const x1 = x * ca - z * sa;
        const z1 = x * sa + z * ca;
        const y2 = y * cb - z1 * sb;
        const z2 = y * sb + z1 * cb;
        const scale = 2.6 / (3.4 + z2);
        return [cx + x1 * radius * scale, cy + y2 * radius * scale] as [number, number];
      });

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = Math.max(1.5, dpr * 1.6);
      ctx.beginPath();
      for (const [a, b] of edges) {
        ctx.moveTo(projected[a][0], projected[a][1]);
        ctx.lineTo(projected[b][0], projected[b][1]);
      }
      ctx.stroke();

      sampleAcc += dt;
      frameCount += 1;
      if (sampleAcc >= 0.5) {
        propsRef.current.onFrameSample?.({
          timeSec,
          fps: Math.round(frameCount / sampleAcc),
          renderer: 'Canvas2D',
        });
        sampleAcc = 0;
        frameCount = 0;
      }

      rafId = requestAnimationFrame(draw2D);
    };

    rafId = requestAnimationFrame(draw2D);
    return () => {
      cancelAnimationFrame(rafId);
      onCanvasReady?.(null);
    };
  }, [onCanvasReady]);

  return (
    <div className={`relative w-full ${heightClass} overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950`}>
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-mono text-slate-200/90">
        <span className="tabular-nums">
          {BACKEND_LABELS[activeBackend]} · {BACKEND_SURFACE[activeBackend]} · {platform}
        </span>
        <span className="tabular-nums">{rendererKind} presenter</span>
      </div>
    </div>
  );
};
