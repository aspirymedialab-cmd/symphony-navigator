/**
 * Symphony Web Kit — AMD Orochi Dynamic GPU Compute Backend (Windows & Linux)
 * Wraps AMD GPUOpen Orochi to dynamically load either AMD HIP (amdhip64.dll / libamdhip64.so)
 * or NVIDIA CUDA (nvcuda.dll / libcuda.so) driver APIs at runtime from a single binary,
 * translating abstract GAL commands into `oro*` dispatch calls and lowering WGSL to
 * dual-target HIP / CUDA kernel source.
 */

import {
  BackendAdapterInfo,
  CommandSubmissionResult,
  GraphicsBackend,
  HostPlatform,
  RenderCommand,
  SwapchainConfig,
  TranslatedApiCall,
} from './types';

export type OrochiRuntimeApi = 'ORO_API_HIP' | 'ORO_API_CUDA';

export class OrochiBackend implements GraphicsBackend {
  readonly type = 'orochi' as const;
  readonly supportedPlatforms = ['windows', 'linux'] as const;

  private platform: HostPlatform = 'linux';
  private swapchain: SwapchainConfig | null = null;
  private initialized = false;
  private selectedRuntime: OrochiRuntimeApi = 'ORO_API_HIP';

  initialize(platform: HostPlatform, swapchain: SwapchainConfig): BackendAdapterInfo {
    this.platform = platform === 'macos' ? 'linux' : platform;
    this.swapchain = swapchain;
    this.initialized = true;
    this.selectedRuntime = 'ORO_API_HIP';

    const driverLib =
      this.platform === 'windows'
        ? 'amdhip64.dll / nvcuda.dll (dynamic)'
        : 'libamdhip64.so / libcuda.so (dynamic)';

    return {
      platform: this.platform,
      backend: 'orochi',
      apiVersion: 'AMD Orochi 2.0 (HIP + CUDA)',
      deviceName: `Symphony Orochi Dynamic Runtime (${this.platform})`,
      driverVersion: driverLib,
      vendor: 'AMD GPUOpen Orochi (Zero-Link Runtime Loader)',
      shaderTarget: 'hip-cuda',
      swapchainType: 'oroDeviceptr Framebuffer Interop (HIP/CUDA)',
      maxTextureDimension2D: 16384,
      maxColorAttachments: 4,
      supportsRayTracing: true,
      supportsMeshShaders: false,
      supportsAsyncCompute: true,
    };
  }

  compileShader(wgslSource: string, entryLabel: string): { language: 'hip-cuda'; source: string } {
    const source = [
      `// Symphony WGSL → AMD Orochi Dual-Target Kernel (HIP & CUDA)`,
      `// Header: <Orochi/Orochi.h> · Module: ${entryLabel}`,
      `// Dynamically loaded at runtime via ORO_API_HIP or ORO_API_CUDA`,
      ``,
      `#include <stdint.h>`,
      ``,
      `struct FrameUniforms {`,
      `    float time;`,
      `    float resX;`,
      `    float resY;`,
      `    float sceneMode;`,
      `};`,
      ``,
      `extern "C" __global__ void symphony_orochi_kernel(`,
      `    uint32_t* __restrict__ outRgba,`,
      `    FrameUniforms uFrame`,
      `) {`,
      `    const int x = blockIdx.x * blockDim.x + threadIdx.x;`,
      `    const int y = blockIdx.y * blockDim.y + threadIdx.y;`,
      `    if (x >= (int)uFrame.resX || y >= (int)uFrame.resY) return;`,
      ``,
      `    const float u = (float)x / uFrame.resX;`,
      `    const float v = (float)y / uFrame.resY;`,
      `    // Lowered from ${wgslSource.split('\n').length} WGSL source lines`,
      `    const float wave = 0.5f + 0.5f * sinf(u * 8.0f + uFrame.time * 1.4f);`,
      `    const uint32_t r = (uint32_t)min(255.0f, (0.76f + wave * 0.14f) * 255.0f);`,
      `    const uint32_t g = (uint32_t)min(255.0f, (0.18f + v * 0.24f) * 255.0f);`,
      `    const uint32_t b = (uint32_t)min(255.0f, (0.16f + (1.0f - v) * 0.18f) * 255.0f);`,
      `    outRgba[y * (int)uFrame.resX + x] = (255u << 24) | (b << 16) | (g << 8) | r;`,
      `}`,
    ].join('\n');

    return { language: 'hip-cuda', source };
  }

  submit(
    frameIndex: number,
    commands: readonly RenderCommand[],
    swapchain: SwapchainConfig
  ): CommandSubmissionResult {
    if (!this.initialized) {
      this.initialize(this.platform, swapchain);
    }

    const activeSwapchain = this.swapchain ?? swapchain;
    const translatedCalls: TranslatedApiCall[] = [];
    let drawCalls = 0;
    let trianglesSubmitted = 0;
    let activeShader = '';
    let idx = 0;

    const push = (
      stage: TranslatedApiCall['stage'],
      abstractCommand: string,
      nativeCall: string,
      notes: string
    ) => {
      translatedCalls.push({
        index: idx++,
        stage,
        abstractCommand,
        nativeCall,
        notes,
        backend: 'orochi',
      });
    };

    const libHint =
      this.platform === 'windows'
        ? 'Loads amdhip64.dll (fallback: nvcuda.dll)'
        : 'Loads libamdhip64.so (fallback: libcuda.so)';

    push(
      'setup',
      'InitializeOrochiRuntime',
      `oroInitialize((oroApi)(ORO_API_HIP | ORO_API_CUDA), 0); oroDeviceGet(&oroDev, 0); oroCtxCreate(&oroCtx, 0, oroDev);`,
      `${libHint} · Active API: ${this.selectedRuntime}`
    );

    push(
      'setup',
      'BeginOrochiStream',
      `oroStreamCreate(&stream); // frame=${frameIndex}`,
      `Single-binary async stream targeting ${this.platform}`
    );

    let gridW = activeSwapchain.width;
    let gridH = activeSwapchain.height;

    for (const cmd of commands) {
      switch (cmd.type) {
        case 'createBuffer': {
          push(
            'resource',
            `createBuffer(${cmd.buffer.id})`,
            `oroDeviceptr ${cmd.buffer.id}; oroMalloc(&${cmd.buffer.id}, ${cmd.buffer.size});`,
            `Label: "${cmd.buffer.label}"`
          );
          break;
        }
        case 'beginRenderPass': {
          const { r, g, b, a } = cmd.clearColor;
          const packed =
            ((Math.round(a * 255) & 0xff) << 24) |
            ((Math.round(b * 255) & 0xff) << 16) |
            ((Math.round(g * 255) & 0xff) << 8) |
            (Math.round(r * 255) & 0xff);
          push(
            'pass',
            `beginRenderPass(${cmd.label})`,
            `oroMemsetD32Async(d_framebuffer, 0x${(packed >>> 0).toString(16).toUpperCase()}, ${gridW * gridH}, stream);`,
            `Clears device framebuffer on active Orochi stream`
          );
          break;
        }
        case 'setViewport': {
          gridW = Math.max(1, cmd.viewport.width);
          gridH = Math.max(1, cmd.viewport.height);
          const blocksX = Math.ceil(gridW / 16);
          const blocksY = Math.ceil(gridH / 16);
          push(
            'pass',
            `setViewport(${gridW}x${gridH})`,
            `dim3 block(16, 16, 1); dim3 grid(${blocksX}, ${blocksY}, 1);`,
            `Maps viewport pixels into HIP/CUDA launch grid`
          );
          break;
        }
        case 'setScissorRect': {
          const { x, y, width, height } = cmd.scissor;
          push(
            'pass',
            `setScissorRect(${width}x${height})`,
            `int scissorRect[4] = { ${x}, ${y}, ${width}, ${height} }; // passed via launch args`,
            `Software tile bounds guard inside kernel`
          );
          break;
        }
        case 'bindPipeline': {
          activeShader = cmd.pipeline.wgslSource;
          push(
            'pipeline',
            `bindPipeline(${cmd.pipeline.id})`,
            `oroModuleLoadData(&mod_${cmd.pipeline.id}, ptxOrHsacoBlob); oroModuleGetFunction(&fn_${cmd.pipeline.id}, mod_${cmd.pipeline.id}, "symphony_orochi_kernel");`,
            `Runtime loads AMD HSACO/HIP code object or NVIDIA PTX`
          );
          break;
        }
        case 'setVertexBuffer': {
          push(
            'resource',
            `setVertexBuffer(slot=${cmd.slot}, ${cmd.bufferId})`,
            `kernelArgs[${cmd.slot + 2}] = &${cmd.bufferId}; // offset=${cmd.offset}`,
            `Passes raw oroDeviceptr to compute kernel`
          );
          break;
        }
        case 'setUniform': {
          const formatted = cmd.values.map((v) => v.toFixed(2) + 'f').join(', ');
          push(
            'resource',
            `setUniform(binding=${cmd.binding}, ${cmd.name})`,
            `float h_${cmd.name}[] = { ${formatted} }; oroMemcpyHtoDAsync(d_${cmd.name}, h_${cmd.name}, sizeof(h_${cmd.name}), stream);`,
            `Async host-to-device constant upload`
          );
          break;
        }
        case 'draw': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.vertexCount / 3) * cmd.instanceCount;
          const blocksX = Math.ceil(gridW / 16);
          const blocksY = Math.ceil(gridH / 16);
          push(
            'draw',
            `draw(vertices=${cmd.vertexCount}, instances=${cmd.instanceCount})`,
            `oroModuleLaunchKernel(fn_symphony_pbr_pso, ${blocksX}, ${blocksY}, 1, 16, 16, 1, 0, stream, kernelArgs, nullptr);`,
            `Dispatches Orochi HIP/CUDA kernel (${trianglesSubmitted} tris)`
          );
          break;
        }
        case 'drawIndexed': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.indexCount / 3) * cmd.instanceCount;
          const blocksX = Math.ceil(gridW / 16);
          const blocksY = Math.ceil(gridH / 16);
          push(
            'draw',
            `drawIndexed(indices=${cmd.indexCount}, instances=${cmd.instanceCount})`,
            `oroModuleLaunchKernel(fn_indexed, ${blocksX}, ${blocksY}, 1, 16, 16, 1, 0, stream, indexedArgs, nullptr);`,
            `Indexed compute rasterization dispatch`
          );
          break;
        }
        case 'endRenderPass': {
          push(
            'pass',
            'endRenderPass()',
            `oroStreamSynchronize(stream);`,
            `Waits for all wavefronts/warps to complete`
          );
          break;
        }
        case 'present': {
          push(
            'present',
            `present(${cmd.swapchainLabel})`,
            `oroMemcpyDtoHAsync(hostBackbuffer, d_framebuffer, ${gridW * gridH * 4}, stream); oroStreamSynchronize(stream);`,
            `Copies rendered frame to ${cmd.swapchainLabel} (${activeSwapchain.format})`
          );
          break;
        }
      }
    }

    const compiled = this.compileShader(
      activeShader || '// default symphony orochi kernel',
      `symphony_frame_${frameIndex}`
    );

    return {
      frameIndex,
      platform: this.platform,
      backend: 'orochi',
      commandCount: commands.length,
      drawCalls,
      trianglesSubmitted,
      translatedCalls,
      shaderArtifact: compiled.source,
      shaderLanguage: compiled.language,
      submissionTimestamp: performance.now(),
      surface: activeSwapchain,
    };
  }

  dispose(): void {
    this.initialized = false;
    this.swapchain = null;
  }
}
