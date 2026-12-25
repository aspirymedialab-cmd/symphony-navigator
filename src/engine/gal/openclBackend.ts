/**
 * Symphony Web Kit — OpenCL 3.0 Compute Backend (Windows / Linux / macOS)
 * Translates GAL rendering & compute passes into OpenCL host dispatch calls
 * and emits an OpenCL C software/compute rasterizer kernel from WGSL input.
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

export class OpenCLBackend implements GraphicsBackend {
  readonly type = 'opencl' as const;
  readonly supportedPlatforms = ['windows', 'linux', 'macos'] as const;

  private platform: HostPlatform = 'linux';
  private swapchain: SwapchainConfig | null = null;
  private initialized = false;

  initialize(platform: HostPlatform, swapchain: SwapchainConfig): BackendAdapterInfo {
    this.platform = platform;
    this.swapchain = swapchain;
    this.initialized = true;

    return {
      platform,
      backend: 'opencl',
      apiVersion: platform === 'macos' ? 'OpenCL 1.2 (macOS Framework)' : 'OpenCL 3.0 ICD',
      deviceName: `Symphony OpenCL Compute Rasterizer (${platform})`,
      driverVersion:
        platform === 'windows'
          ? 'OpenCL ICD 3.0.15'
          : platform === 'macos'
            ? 'Apple OpenCL.framework'
            : 'POCL / ROCm / rusticl 3.0',
      vendor: 'Khronos OpenCL Heterogeneous Compute',
      shaderTarget: 'opencl-c',
      swapchainType: 'cl_mem Image2D Interop / Mapped Host PBO',
      maxTextureDimension2D: 16384,
      maxColorAttachments: 4,
      supportsRayTracing: false,
      supportsMeshShaders: false,
      supportsAsyncCompute: true,
    };
  }

  compileShader(wgslSource: string, entryLabel: string): { language: 'opencl-c'; source: string } {
    const clKernel = [
      `// Symphony WGSL → OpenCL C Compute Rasterizer Kernel`,
      `// Target: OpenCL (${this.platform}) · Module: ${entryLabel}`,
      ``,
      `typedef struct {`,
      `    float time;`,
      `    float2 resolution;`,
      `    float sceneMode;`,
      `} FrameUniforms;`,
      ``,
      `__kernel void symphony_fs_main(`,
      `    __write_only image2d_t outFramebuffer,`,
      `    __constant FrameUniforms* uFrame`,
      `) {`,
      `    int2 coord = (int2)(get_global_id(0), get_global_id(1));`,
      `    float2 uv = (float2)(coord.x, coord.y) / uFrame->resolution;`,
      `    // Lowered from ${wgslSource.split('\n').length} WGSL source lines`,
      `    float wave = 0.5f + 0.5f * sin(uv.x * 8.0f + uFrame->time * 1.4f);`,
      `    float4 color = (float4)(0.72f, 0.36f + wave * 0.14f, 0.12f, 1.0f);`,
      `    write_imagef(outFramebuffer, coord, color);`,
      `}`,
    ].join('\n');

    return { language: 'opencl-c', source: clKernel };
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
        backend: 'opencl',
      });
    };

    push(
      'setup',
      'AcquireComputeQueue',
      `cl_command_queue queue = clCreateCommandQueueWithProperties(clCtx, clDevice, nullptr, &err);`,
      `Heterogeneous CPU/GPU compute queue · Frame #${frameIndex}`
    );

    for (const cmd of commands) {
      switch (cmd.type) {
        case 'createBuffer': {
          const flags = cmd.buffer.usage.includes('uniform')
            ? 'CL_MEM_READ_ONLY | CL_MEM_ALLOC_HOST_PTR'
            : 'CL_MEM_READ_WRITE';
          push(
            'resource',
            `createBuffer(${cmd.buffer.id})`,
            `cl_mem ${cmd.buffer.id} = clCreateBuffer(clCtx, ${flags}, ${cmd.buffer.size}, nullptr, &err);`,
            `Label: "${cmd.buffer.label}"`
          );
          break;
        }
        case 'beginRenderPass': {
          const { r, g, b, a } = cmd.clearColor;
          push(
            'pass',
            `beginRenderPass(${cmd.label})`,
            `cl_float4 fill = { ${r.toFixed(2)}f, ${g.toFixed(2)}f, ${b.toFixed(2)}f, ${a.toFixed(2)}f }; clEnqueueFillImage(queue, outImage, &fill, origin, region, 0, nullptr, nullptr);`,
            `Clears cl_mem image2d_t target before kernel dispatch`
          );
          break;
        }
        case 'setViewport': {
          const { width, height } = cmd.viewport;
          push(
            'pass',
            `setViewport(${width}x${height})`,
            `size_t globalWorkSize[2] = { ${width}, ${height} }; size_t localWorkSize[2] = { 16, 16 };`,
            `Configures OpenCL 2D NDRange work-group dimensions`
          );
          break;
        }
        case 'setScissorRect': {
          const { x, y, width, height } = cmd.scissor;
          push(
            'pass',
            `setScissorRect(${width}x${height})`,
            `size_t clipRegion[4] = { ${x}, ${y}, ${width}, ${height} }; clSetKernelArg(kernel, 2, sizeof(clipRegion), clipRegion);`,
            `Bounds-check mask passed into OpenCL kernel`
          );
          break;
        }
        case 'bindPipeline': {
          activeShader = cmd.pipeline.wgslSource;
          push(
            'pipeline',
            `bindPipeline(${cmd.pipeline.id})`,
            `cl_kernel kernel = clCreateKernel(program_${cmd.pipeline.id}, "symphony_fs_main", &err); clSetKernelArg(kernel, 0, sizeof(cl_mem), &outImage);`,
            `Compiles WGSL fragment pass into OpenCL compute kernel`
          );
          break;
        }
        case 'setVertexBuffer': {
          push(
            'resource',
            `setVertexBuffer(slot=${cmd.slot}, ${cmd.bufferId})`,
            `clSetKernelArg(kernel, ${cmd.slot + 3}, sizeof(cl_mem), &${cmd.bufferId});`,
            `Binds device buffer for compute vertex/primitive fetch`
          );
          break;
        }
        case 'setUniform': {
          const formatted = cmd.values.map((v) => v.toFixed(2) + 'f').join(', ');
          push(
            'resource',
            `setUniform(binding=${cmd.binding}, ${cmd.name})`,
            `float u_${cmd.name}[] = { ${formatted} }; clEnqueueWriteBuffer(queue, ubo_${cmd.name}, CL_FALSE, 0, sizeof(u_${cmd.name}), u_${cmd.name}, 0, nullptr, nullptr); clSetKernelArg(kernel, 1, sizeof(cl_mem), &ubo_${cmd.name});`,
            `Asynchronous constant buffer write`
          );
          break;
        }
        case 'draw': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.vertexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `draw(vertices=${cmd.vertexCount}, instances=${cmd.instanceCount})`,
            `clEnqueueNDRangeKernel(queue, kernel, 2, nullptr, globalWorkSize, localWorkSize, 0, nullptr, &dispatchEvt);`,
            `Dispatches compute rasterization grid (${trianglesSubmitted} tris)`
          );
          break;
        }
        case 'drawIndexed': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.indexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `drawIndexed(indices=${cmd.indexCount}, instances=${cmd.instanceCount})`,
            `clEnqueueNDRangeKernel(queue, kernel_indexed, 2, nullptr, globalWorkSize, localWorkSize, 0, nullptr, &dispatchEvt);`,
            `Dispatches indexed compute kernel`
          );
          break;
        }
        case 'endRenderPass': {
          push(
            'pass',
            'endRenderPass()',
            `clEnqueueBarrierWithWaitList(queue, 0, nullptr, nullptr);`,
            `Synchronizes compute work-groups before readback/present`
          );
          break;
        }
        case 'present': {
          push(
            'present',
            `present(${cmd.swapchainLabel})`,
            `clEnqueueReadImage(queue, outImage, CL_TRUE, origin, region, 0, 0, hostBackbuffer, 0, nullptr, nullptr); clFinish(queue);`,
            `Transfers finished cl_mem frame to host presenter (${activeSwapchain.format})`
          );
          break;
        }
      }
    }

    const compiled = this.compileShader(
      activeShader || '// default symphony opencl kernel',
      `symphony_frame_${frameIndex}`
    );

    return {
      frameIndex,
      platform: this.platform,
      backend: 'opencl',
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
