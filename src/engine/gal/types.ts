/**
 * Symphony Web Kit — Graphics Abstraction Layer (GAL) Core Types
 * Offshoot lineage: Netscape/Mozilla Gecko Frame Pipeline → Symphony Web Kit HAL
 *
 * Routes platform-neutral rendering commands to:
 *   - Vulkan 1.3 backend on Windows and Linux
 *   - Metal 3 backend on macOS
 *   - WebGPU live context (with seamless backend bridge)
 */

export type HostPlatform = 'windows' | 'linux' | 'macos';

export type NativeBackendType =
  | 'vulkan'
  | 'metal'
  | 'directx12'
  | 'opengl'
  | 'opencl'
  | 'orochi'
  | 'rtxkit';

export type GraphicsBackendType = NativeBackendType | 'webgpu';

export type ShaderLanguage =
  | 'wgsl'
  | 'spirv'
  | 'msl'
  | 'hlsl'
  | 'glsl'
  | 'opencl-c'
  | 'hip-cuda'
  | 'slang-rtx';

export type BufferUsageFlag = 'vertex' | 'index' | 'uniform' | 'storage' | 'copy-src' | 'copy-dst';

export type TextureFormat =
  | 'bgra8unorm'
  | 'rgba8unorm'
  | 'rgba16float'
  | 'depth24plus-stencil8'
  | 'depth32float';

export type PresentMode = 'fifo' | 'mailbox' | 'immediate';

export type PowerPreference = 'high-performance' | 'low-power';

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface ViewportRect {
  x: number;
  y: number;
  width: number;
  height: number;
  minDepth: number;
  maxDepth: number;
}

export interface ScissorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BufferDescriptor {
  id: string;
  label: string;
  size: number;
  usage: BufferUsageFlag[];
}

export interface PipelineDescriptor {
  id: string;
  label: string;
  topology: 'triangle-list' | 'triangle-strip' | 'line-list';
  cullMode: 'none' | 'front' | 'back';
  colorFormat: TextureFormat;
  depthFormat?: TextureFormat;
  blendEnabled: boolean;
  vertexEntry: string;
  fragmentEntry: string;
  wgslSource: string;
}

export interface SwapchainConfig {
  width: number;
  height: number;
  format: TextureFormat;
  presentMode: PresentMode;
  alphaMode: 'opaque' | 'premultiplied';
  frameCount: number;
}

export type RenderCommand =
  | {
      type: 'beginRenderPass';
      label: string;
      clearColor: RgbaColor;
      loadOp: 'clear' | 'load';
      storeOp: 'store' | 'discard';
    }
  | {
      type: 'setViewport';
      viewport: ViewportRect;
    }
  | {
      type: 'setScissorRect';
      scissor: ScissorRect;
    }
  | {
      type: 'createBuffer';
      buffer: BufferDescriptor;
    }
  | {
      type: 'bindPipeline';
      pipeline: PipelineDescriptor;
    }
  | {
      type: 'setVertexBuffer';
      slot: number;
      bufferId: string;
      offset: number;
    }
  | {
      type: 'setUniform';
      binding: number;
      name: string;
      values: number[];
    }
  | {
      type: 'draw';
      vertexCount: number;
      instanceCount: number;
      firstVertex: number;
      firstInstance: number;
    }
  | {
      type: 'drawIndexed';
      indexCount: number;
      instanceCount: number;
      firstIndex: number;
      baseVertex: number;
      firstInstance: number;
    }
  | {
      type: 'endRenderPass';
    }
  | {
      type: 'present';
      swapchainLabel: string;
    };

export interface TranslatedApiCall {
  index: number;
  stage: 'setup' | 'pass' | 'pipeline' | 'resource' | 'draw' | 'present';
  abstractCommand: string;
  nativeCall: string;
  notes: string;
  backend: Exclude<GraphicsBackendType, 'webgpu'>;
}

export interface BackendAdapterInfo {
  platform: HostPlatform;
  backend: Exclude<GraphicsBackendType, 'webgpu'>;
  apiVersion: string;
  deviceName: string;
  driverVersion: string;
  vendor: string;
  shaderTarget: ShaderLanguage;
  swapchainType: string;
  maxTextureDimension2D: number;
  maxColorAttachments: number;
  supportsRayTracing: boolean;
  supportsMeshShaders: boolean;
  supportsAsyncCompute: boolean;
}

export interface CommandSubmissionResult {
  frameIndex: number;
  platform: HostPlatform;
  backend: Exclude<GraphicsBackendType, 'webgpu'>;
  commandCount: number;
  drawCalls: number;
  trianglesSubmitted: number;
  translatedCalls: TranslatedApiCall[];
  shaderArtifact: string;
  shaderLanguage: ShaderLanguage;
  submissionTimestamp: number;
  surface: SwapchainConfig;
}

export interface GraphicsBackend {
  readonly type: Exclude<GraphicsBackendType, 'webgpu'>;
  readonly supportedPlatforms: readonly HostPlatform[];
  initialize(platform: HostPlatform, swapchain: SwapchainConfig): BackendAdapterInfo;
  submit(
    frameIndex: number,
    commands: readonly RenderCommand[],
    swapchain: SwapchainConfig
  ): CommandSubmissionResult;
  compileShader(wgslSource: string, entryLabel: string): {
    language: ShaderLanguage;
    source: string;
  };
  dispose(): void;
}

export interface WebGPUContextState {
  status: 'idle' | 'initializing' | 'native-ready' | 'bridged-ready' | 'error';
  hasNativeNavigatorGpu: boolean;
  preferredFormat: TextureFormat;
  powerPreference: PowerPreference;
  activePlatform: HostPlatform;
  activeBackend: Exclude<GraphicsBackendType, 'webgpu'>;
  adapterInfo: {
    vendor: string;
    architecture: string;
    device: string;
    description: string;
    isFallbackAdapter: boolean;
  };
  enabledFeatures: string[];
  limits: {
    maxTextureDimension2D: number;
    maxBindGroups: number;
    maxBufferSizeBytes: number;
    maxComputeWorkgroupSizeX: number;
  };
  canvasConfigured: boolean;
  initDurationMs: number;
  log: string[];
  error?: string;
}

export const PLATFORM_BACKENDS: Record<HostPlatform, readonly NativeBackendType[]> = {
  windows: ['vulkan', 'directx12', 'opengl', 'opencl', 'orochi', 'rtxkit'],
  linux: ['vulkan', 'opengl', 'opencl', 'orochi', 'rtxkit'],
  macos: ['metal', 'opengl', 'opencl'],
};

export const BACKEND_LABELS: Record<NativeBackendType, string> = {
  vulkan: 'Vulkan 1.3',
  metal: 'Metal 3',
  directx12: 'DirectX 12',
  opengl: 'OpenGL 4.6',
  opencl: 'OpenCL 3.0',
  orochi: 'AMD Orochi',
  rtxkit: 'NVIDIA RTX Kit',
};

export const SHADER_LABELS: Record<ShaderLanguage, string> = {
  wgsl: 'WGSL',
  spirv: 'SPIR-V IR',
  msl: 'MSL 3.2',
  hlsl: 'HLSL SM 6.6',
  glsl: 'GLSL 460 Core',
  'opencl-c': 'OpenCL C Kernel',
  'hip-cuda': 'HIP / CUDA (Orochi)',
  'slang-rtx': 'Slang (RTX Neural)',
};

export function getSupportedBackendsForPlatform(
  platform: HostPlatform
): readonly NativeBackendType[] {
  return PLATFORM_BACKENDS[platform];
}

export function resolveBackendForPlatform(
  platform: HostPlatform
): NativeBackendType {
  return platform === 'macos' ? 'metal' : 'vulkan';
}

export function detectHostPlatform(): HostPlatform {
  if (typeof navigator === 'undefined') {
    return 'linux';
  }
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const raw = (nav.userAgentData?.platform || navigator.platform || navigator.userAgent || '').toLowerCase();
  if (raw.includes('mac') || raw.includes('darwin') || raw.includes('iphone') || raw.includes('ipad')) {
    return 'macos';
  }
  if (raw.includes('win')) {
    return 'windows';
  }
  return 'linux';
}
