/**
 * Symphony Web Kit — Unified Graphics Abstraction Layer Router
 * Routes platform-neutral RenderCommands to:
 *   - Vulkan 1.3 (Windows / Linux)
 *   - DirectX 12 Ultimate (Windows)
 *   - Metal 3 (macOS)
 *   - OpenGL 4.6 Core (Windows / Linux / macOS)
 *   - OpenCL 3.0 Compute (Windows / Linux / macOS)
 */

import { DirectX12Backend } from './directx12Backend';
import { MetalBackend } from './metalBackend';
import { OpenCLBackend } from './openclBackend';
import { OpenGLBackend } from './openglBackend';
import { OrochiBackend } from './orochiBackend';
import { RtxKitBackend } from './rtxKitBackend';
import {
  BackendAdapterInfo,
  CommandSubmissionResult,
  detectHostPlatform,
  getSupportedBackendsForPlatform,
  GraphicsBackend,
  HostPlatform,
  NativeBackendType,
  RenderCommand,
  resolveBackendForPlatform,
  SwapchainConfig,
} from './types';
import { VulkanBackend } from './vulkanBackend';

export const DEFAULT_SYMPHONY_WGSL = `struct FrameUniforms {
  time: f32,
  resolution: vec2<f32>,
  sceneMode: f32,
};

@group(0) @binding(0)
var<uniform> uFrame: FrameUniforms;

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) idx: u32) -> VertexOutput {
  var positions = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>(3.0, -1.0),
    vec2<f32>(-1.0, 3.0)
  );
  var out: VertexOutput;
  let pos = positions[idx];
  out.position = vec4<f32>(pos, 0.0, 1.0);
  out.uv = 0.5 * pos + vec2<f32>(0.5);
  return out;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {
  let wave = 0.5 + 0.5 * sin(in.uv.x * 8.0 + uFrame.time * 1.4);
  let horizon = smoothstep(0.0, 1.0, in.uv.y);
  let base = mix(vec3<f32>(0.02, 0.14, 0.28), vec3<f32>(0.0, 0.47, 0.83), horizon);
  return vec4<f32>(base + wave * 0.12, 1.0);
}`;

const SWAPCHAIN_LABELS: Record<NativeBackendType, string> = {
  vulkan: 'VkSwapchainKHR#0',
  metal: 'CAMetalLayer#0',
  directx12: 'IDXGISwapChain4#0',
  opengl: 'GLFramebuffer#0',
  opencl: 'cl_mem_Image2D#0',
  orochi: 'oroDeviceptr#0',
  rtxkit: 'NRD_REBLUR_Out#0',
};

export class SymphonyGraphicsRouter {
  private readonly backends: Record<NativeBackendType, GraphicsBackend> = {
    vulkan: new VulkanBackend(),
    metal: new MetalBackend(),
    directx12: new DirectX12Backend(),
    opengl: new OpenGLBackend(),
    opencl: new OpenCLBackend(),
    orochi: new OrochiBackend(),
    rtxkit: new RtxKitBackend(),
  };

  private activePlatform: HostPlatform;
  private activeBackendType: NativeBackendType;
  private activeBackend: GraphicsBackend;
  private adapterInfo: BackendAdapterInfo;
  private swapchain: SwapchainConfig;
  private frameCounter = 0;

  constructor(
    initialPlatform?: HostPlatform,
    initialBackend?: NativeBackendType,
    swapchain?: Partial<SwapchainConfig>
  ) {
    this.activePlatform = initialPlatform ?? detectHostPlatform();
    const allowed = getSupportedBackendsForPlatform(this.activePlatform);
    this.activeBackendType =
      initialBackend && allowed.includes(initialBackend)
        ? initialBackend
        : resolveBackendForPlatform(this.activePlatform);
    this.activeBackend = this.backends[this.activeBackendType];

    this.swapchain = {
      width: swapchain?.width ?? 1280,
      height: swapchain?.height ?? 720,
      format:
        swapchain?.format ??
        (this.activeBackendType === 'metal' || this.activeBackendType === 'directx12'
          ? 'bgra8unorm'
          : 'rgba8unorm'),
      presentMode: swapchain?.presentMode ?? 'fifo',
      alphaMode: swapchain?.alphaMode ?? 'opaque',
      frameCount: swapchain?.frameCount ?? 3,
    };
    this.adapterInfo = this.activeBackend.initialize(this.activePlatform, this.swapchain);
  }

  getPlatform(): HostPlatform {
    return this.activePlatform;
  }

  getBackendType(): NativeBackendType {
    return this.activeBackendType;
  }

  getSupportedBackends(): readonly NativeBackendType[] {
    return getSupportedBackendsForPlatform(this.activePlatform);
  }

  getAdapterInfo(): BackendAdapterInfo {
    return this.adapterInfo;
  }

  getSwapchain(): SwapchainConfig {
    return this.swapchain;
  }

  setPlatform(platform: HostPlatform): BackendAdapterInfo {
    this.activeBackend.dispose();
    this.activePlatform = platform;
    const allowed = getSupportedBackendsForPlatform(platform);
    // Keep current cross-platform backend (OpenGL / OpenCL) when switching OS if supported
    const nextBackendType = allowed.includes(this.activeBackendType)
      ? this.activeBackendType
      : resolveBackendForPlatform(platform);
    this.activeBackendType = nextBackendType;
    this.activeBackend = this.backends[nextBackendType];
    this.swapchain = {
      ...this.swapchain,
      format:
        nextBackendType === 'metal' || nextBackendType === 'directx12'
          ? 'bgra8unorm'
          : 'rgba8unorm',
    };
    this.adapterInfo = this.activeBackend.initialize(platform, this.swapchain);
    return this.adapterInfo;
  }

  setBackend(backend: NativeBackendType): BackendAdapterInfo {
    const allowed = getSupportedBackendsForPlatform(this.activePlatform);
    if (!allowed.includes(backend)) {
      return this.adapterInfo;
    }
    this.activeBackend.dispose();
    this.activeBackendType = backend;
    this.activeBackend = this.backends[backend];
    this.swapchain = {
      ...this.swapchain,
      format:
        backend === 'metal' || backend === 'directx12' ? 'bgra8unorm' : 'rgba8unorm',
    };
    this.adapterInfo = this.activeBackend.initialize(this.activePlatform, this.swapchain);
    return this.adapterInfo;
  }

  updateSwapchain(partial: Partial<SwapchainConfig>): SwapchainConfig {
    this.swapchain = { ...this.swapchain, ...partial };
    this.adapterInfo = this.activeBackend.initialize(this.activePlatform, this.swapchain);
    return this.swapchain;
  }

  submitFrame(commands: readonly RenderCommand[]): CommandSubmissionResult {
    this.frameCounter += 1;
    return this.activeBackend.submit(this.frameCounter, commands, this.swapchain);
  }

  buildSampleSceneCommands(options: {
    timeSec: number;
    sceneMode: number;
    triangleCount: number;
    wireframe: boolean;
    clearColor?: { r: number; g: number; b: number; a: number };
    wgslSource?: string;
  }): RenderCommand[] {
    const clear = options.clearColor ?? { r: 0.04, g: 0.09, b: 0.16, a: 1.0 };
    const w = this.swapchain.width;
    const h = this.swapchain.height;
    const vertexCount = Math.max(3, options.triangleCount * 3);

    return [
      {
        type: 'createBuffer',
        buffer: {
          id: 'vbo_symphony_scene',
          label: 'Symphony Geometry Vertex Buffer',
          size: vertexCount * 32,
          usage: ['vertex', 'copy-dst'],
        },
      },
      {
        type: 'beginRenderPass',
        label: 'SymphonyPrimaryPass',
        clearColor: clear,
        loadOp: 'clear',
        storeOp: 'store',
      },
      {
        type: 'setViewport',
        viewport: { x: 0, y: 0, width: w, height: h, minDepth: 0, maxDepth: 1 },
      },
      {
        type: 'setScissorRect',
        scissor: { x: 0, y: 0, width: w, height: h },
      },
      {
        type: 'bindPipeline',
        pipeline: {
          id: options.wireframe ? 'symphony_wireframe_pso' : 'symphony_pbr_pso',
          label: options.wireframe ? 'Wireframe Raster Pipeline' : 'Symphony WebGPU Surface Pipeline',
          topology: options.wireframe ? 'line-list' : 'triangle-list',
          cullMode: options.wireframe ? 'none' : 'back',
          colorFormat: this.swapchain.format,
          depthFormat: 'depth24plus-stencil8',
          blendEnabled: true,
          vertexEntry: 'vs_main',
          fragmentEntry: 'fs_main',
          wgslSource: options.wgslSource ?? DEFAULT_SYMPHONY_WGSL,
        },
      },
      {
        type: 'setVertexBuffer',
        slot: 0,
        bufferId: 'vbo_symphony_scene',
        offset: 0,
      },
      {
        type: 'setUniform',
        binding: 0,
        name: 'uFrame',
        values: [options.timeSec, w, h, options.sceneMode],
      },
      {
        type: 'draw',
        vertexCount,
        instanceCount: 1,
        firstVertex: 0,
        firstInstance: 0,
      },
      {
        type: 'endRenderPass',
      },
      {
        type: 'present',
        swapchainLabel: SWAPCHAIN_LABELS[this.activeBackendType],
      },
    ];
  }
}
