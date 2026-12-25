/**
 * Symphony Web Kit — NVIDIA RTX Kit Backend (Windows & Linux)
 * Routes GAL commands through the NVIDIA RTX Kit neural & path-tracing stack:
 *   - RTX Mega Geometry (cluster BLAS / TLAS acceleration)
 *   - RTXDI (spatiotemporal direct illumination resampling)
 *   - RTXGI (multi-bounce global illumination probes)
 *   - RTX Neural Shaders (Slang cooperative vector shading & NTC)
 *   - NRD (NVIDIA Real-Time Denoisers REBLUR pass)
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

export class RtxKitBackend implements GraphicsBackend {
  readonly type = 'rtxkit' as const;
  readonly supportedPlatforms = ['windows', 'linux'] as const;

  private platform: HostPlatform = 'windows';
  private swapchain: SwapchainConfig | null = null;
  private initialized = false;

  initialize(platform: HostPlatform, swapchain: SwapchainConfig): BackendAdapterInfo {
    this.platform = platform === 'macos' ? 'linux' : platform;
    this.swapchain = swapchain;
    this.initialized = true;

    const hostApi =
      this.platform === 'windows' ? 'D3D12 / Vulkan Ray Tracing' : 'Vulkan 1.3 (VK_KHR_ray_tracing_pipeline)';

    return {
      platform: this.platform,
      backend: 'rtxkit',
      apiVersion: 'NVIDIA RTX Kit (RTXDI · RTXGI · NRD)',
      deviceName: `Symphony RTX Kit Pipeline (${this.platform})`,
      driverVersion: `RTX Mega Geometry + Neural Shaders · ${hostApi}`,
      vendor: 'NVIDIA RTX Kit (Tensor + RT Cores)',
      shaderTarget: 'slang-rtx',
      swapchainType:
        this.platform === 'windows'
          ? 'IDXGISwapChain4 + NRD REBLUR Output'
          : 'VkSwapchainKHR + NRD REBLUR Output',
      maxTextureDimension2D: 16384,
      maxColorAttachments: 8,
      supportsRayTracing: true,
      supportsMeshShaders: true,
      supportsAsyncCompute: true,
    };
  }

  compileShader(wgslSource: string, entryLabel: string): { language: 'slang-rtx'; source: string } {
    const slang = [
      `// Symphony WGSL → Slang RTX Neural Shader (Cooperative Vector IR)`,
      `// Target: NVIDIA RTX Kit (${this.platform}) · Module: ${entryLabel}`,
      `// Stack: RTX Mega Geometry · RTXDI · RTXGI · RTXNS · NRD`,
      ``,
      `import rtxdi;`,
      `import rtxgi;`,
      `import rtxns_coopvec;`,
      ``,
      `struct FrameUniforms {`,
      `    float  time;`,
      `    float2 resolution;`,
      `    float  sceneMode;`,
      `};`,
      ``,
      `ConstantBuffer<FrameUniforms> uFrame : register(b0);`,
      `RWTexture2D<float4> gRadianceOut     : register(u0);`,
      ``,
      `[shader("raygeneration")]`,
      `void symphony_rtx_raygen() {`,
      `    uint2 pixel = DispatchRaysIndex().xy;`,
      `    float2 uv = (float2(pixel) + 0.5f) / uFrame.resolution;`,
      `    // Lowered from ${wgslSource.split('\n').length} WGSL source lines`,
      `    RTXDI_LightSample light = RTXDI_SampleLocalLight(pixel, uFrame.time);`,
      `    float3 gi = RTXGI_EvaluateIndirectIrradiance(uv, light.direction);`,
      `    float3 neuralAlbedo = RTXNS_EvalNeuralMaterial(uv, uFrame.sceneMode);`,
      `    float3 color = neuralAlbedo * (light.radiance + gi);`,
      `    gRadianceOut[pixel] = float4(color, 1.0f);`,
      `}`,
    ].join('\n');

    return { language: 'slang-rtx', source: slang };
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
        backend: 'rtxkit',
      });
    };

    const transport = this.platform === 'windows' ? 'D3D12/VK' : 'Vulkan';

    push(
      'setup',
      'InitRtxKitContext',
      `rtxkit::CreateContext(&rtxCtx, { backend: "${transport}", enableMegaGeometry: true, enableNTC: true });`,
      `Frame #${frameIndex} · Enables cooperative vector neural shading & CLAS BVH`
    );

    for (const cmd of commands) {
      switch (cmd.type) {
        case 'createBuffer': {
          push(
            'resource',
            `createBuffer(${cmd.buffer.id})`,
            `rtxMegaGeom::RegisterClusterBuffer(rtxCtx, "${cmd.buffer.id}", ${cmd.buffer.size});`,
            `Streams cluster geometry into BVH acceleration structure (${cmd.buffer.label})`
          );
          break;
        }
        case 'beginRenderPass': {
          const { r, g, b, a } = cmd.clearColor;
          push(
            'pass',
            `beginRenderPass(${cmd.label})`,
            `rtxgi::UpdateProbes(rtxCtx, frame=${frameIndex}); rtxdi::BeginLightFrame(rtxCtx, clear={ ${r.toFixed(2)}, ${g.toFixed(2)}, ${b.toFixed(2)}, ${a.toFixed(2)} });`,
            `Prepares RTXGI irradiance volume & RTXDI ReSTIR reservoir buffers`
          );
          break;
        }
        case 'setViewport': {
          const { width, height } = cmd.viewport;
          push(
            'pass',
            `setViewport(${width}x${height})`,
            `rtxCtx->SetDispatchDimensions(${width}, ${height}, 1);`,
            `Configures ray generation & NRD denoising resolution`
          );
          break;
        }
        case 'setScissorRect': {
          const { x, y, width, height } = cmd.scissor;
          push(
            'pass',
            `setScissorRect(${width}x${height})`,
            `rtxCtx->SetTileRegion(${x}, ${y}, ${width}, ${height});`,
            `Limits ray dispatch region to active scissor tile`
          );
          break;
        }
        case 'bindPipeline': {
          activeShader = cmd.pipeline.wgslSource;
          push(
            'pipeline',
            `bindPipeline(${cmd.pipeline.id})`,
            `rtxns::BindNeuralMaterialPipeline(rtxCtx, slangMod_${cmd.pipeline.id}, "symphony_rtx_raygen");`,
            `Executes Slang cooperative-vector shader graph on Tensor Cores`
          );
          break;
        }
        case 'setVertexBuffer': {
          push(
            'resource',
            `setVertexBuffer(slot=${cmd.slot}, ${cmd.bufferId})`,
            `rtxMegaGeom::BuildClusterBLAS(rtxCtx, "${cmd.bufferId}", offset=${cmd.offset});`,
            `Updates micro-mesh cluster BLAS & TLAS instances`
          );
          break;
        }
        case 'setUniform': {
          const formatted = cmd.values.map((v) => v.toFixed(2)).join(', ');
          push(
            'resource',
            `setUniform(binding=${cmd.binding}, ${cmd.name})`,
            `rtxdi::SetFrameConstants(rtxCtx, slot=${cmd.binding}, { ${formatted} });`,
            `Updates camera, time, and scene parameters for ReSTIR resampling`
          );
          break;
        }
        case 'draw': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.vertexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `draw(vertices=${cmd.vertexCount}, instances=${cmd.instanceCount})`,
            `rtxCtx->DispatchRays(width, height, 1); // ${trianglesSubmitted} cluster tris`,
            `Traces primary, RTXDI direct, and RTXGI indirect rays`
          );
          break;
        }
        case 'drawIndexed': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.indexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `drawIndexed(indices=${cmd.indexCount}, instances=${cmd.instanceCount})`,
            `rtxMegaGeom::TraceClusterTLAS(rtxCtx, indexCount=${cmd.indexCount}, instances=${cmd.instanceCount});`,
            `Dispatches indexed cluster-accelerated path trace`
          );
          break;
        }
        case 'endRenderPass': {
          push(
            'pass',
            'endRenderPass()',
            `nrd::Denoise(rtxCtx, NRD_METHOD_REBLUR_DIFFUSE_SPECULAR, gRadianceOut, gDenoisedOut);`,
            `Spatio-temporal denoising via NVIDIA Real-Time Denoisers (NRD)`
          );
          break;
        }
        case 'present': {
          push(
            'present',
            `present(${cmd.swapchainLabel})`,
            `rtxCtx->Present("${cmd.swapchainLabel}", gDenoisedOut, format=${activeSwapchain.format});`,
            `Presents denoised path-traced frame (${activeSwapchain.presentMode})`
          );
          break;
        }
      }
    }

    const compiled = this.compileShader(
      activeShader || '// default symphony rtx kit shader',
      `symphony_frame_${frameIndex}`
    );

    return {
      frameIndex,
      platform: this.platform,
      backend: 'rtxkit',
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
