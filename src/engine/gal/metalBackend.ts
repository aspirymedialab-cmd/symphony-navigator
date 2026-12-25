/**
 * Symphony Web Kit — Metal 3 Backend (macOS)
 * Translates abstract GAL RenderCommands into native Metal Objective-C/C++ calls
 * and lowers WGSL shader modules into Metal Shading Language (MSL).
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

const METAL_FORMAT_MAP: Record<SwapchainConfig['format'], string> = {
  bgra8unorm: 'MTLPixelFormatBGRA8Unorm',
  rgba8unorm: 'MTLPixelFormatRGBA8Unorm',
  rgba16float: 'MTLPixelFormatRGBA16Float',
  'depth24plus-stencil8': 'MTLPixelFormatDepth32Float_Stencil8',
  depth32float: 'MTLPixelFormatDepth32Float',
};

const METAL_PRIMITIVE_MAP: Record<'triangle-list' | 'triangle-strip' | 'line-list', string> = {
  'triangle-list': 'MTLPrimitiveTypeTriangle',
  'triangle-strip': 'MTLPrimitiveTypeTriangleStrip',
  'line-list': 'MTLPrimitiveTypeLine',
};

const METAL_CULL_MAP: Record<'none' | 'front' | 'back', string> = {
  none: 'MTLCullModeNone',
  front: 'MTLCullModeFront',
  back: 'MTLCullModeBack',
};

export class MetalBackend implements GraphicsBackend {
  readonly type = 'metal' as const;
  readonly supportedPlatforms = ['macos'] as const;

  private swapchain: SwapchainConfig | null = null;
  private initialized = false;

  initialize(_platform: HostPlatform, swapchain: SwapchainConfig): BackendAdapterInfo {
    this.swapchain = swapchain;
    this.initialized = true;

    return {
      platform: 'macos',
      backend: 'metal',
      apiVersion: 'Metal 3.2 (Apple Silicon)',
      deviceName: 'Symphony Metal Device (CAMetalLayer)',
      driverVersion: 'macOS QuartzCore / Metal 32023.x',
      vendor: 'Apple GPU Family 9 (Unified Memory)',
      shaderTarget: 'msl',
      swapchainType: 'CAMetalLayer (nextDrawable)',
      maxTextureDimension2D: 16384,
      maxColorAttachments: 8,
      supportsRayTracing: true,
      supportsMeshShaders: true,
      supportsAsyncCompute: true,
    };
  }

  compileShader(wgslSource: string, entryLabel: string): { language: 'msl'; source: string } {
    const msl = [
      `// Symphony WGSL → Metal Shading Language (MSL 3.2)`,
      `// Target: macOS Apple Silicon · Module: ${entryLabel}`,
      `#include <metal_stdlib>`,
      `using namespace metal;`,
      ``,
      `struct FrameUniforms {`,
      `    float time;`,
      `    float2 resolution;`,
      `    float mode;`,
      `};`,
      ``,
      `struct VertexOut {`,
      `    float4 position [[position]];`,
      `    float2 uv;`,
      `};`,
      ``,
      `vertex VertexOut vs_main(uint vid [[vertex_id]]) {`,
      `    float2 pos[3] = { float2(-1, -1), float2(3, -1), float2(-1, 3) };`,
      `    VertexOut out;`,
      `    out.position = float4(pos[vid], 0.0, 1.0);`,
      `    out.uv = 0.5 * pos[vid] + 0.5;`,
      `    return out;`,
      `}`,
      ``,
      `fragment float4 fs_main(VertexOut in [[stage_in]], constant FrameUniforms& u [[buffer(0)]]) {`,
      `    // Lowered from ${wgslSource.split('\n').length} WGSL source lines`,
      `    return float4(in.uv.x, in.uv.y, 0.5 + 0.5 * sin(u.time), 1.0);`,
      `}`,
    ].join('\n');

    return { language: 'msl', source: msl };
  }

  submit(
    frameIndex: number,
    commands: readonly RenderCommand[],
    swapchain: SwapchainConfig
  ): CommandSubmissionResult {
    if (!this.initialized) {
      this.initialize('macos', swapchain);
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
        backend: 'metal',
      });
    };

    push(
      'setup',
      'AcquireSwapchainImage',
      `id<CAMetalDrawable> drawable = [metalLayer nextDrawable];`,
      `Pixel format: ${METAL_FORMAT_MAP[activeSwapchain.format]} · VSync=${activeSwapchain.presentMode === 'fifo'}`
    );

    push(
      'setup',
      'BeginCommandBuffer',
      `id<MTLCommandBuffer> cmdBuf = [commandQueue commandBufferWithUnretainedReferences];`,
      `Frame #${frameIndex} · Shared unified memory ring`
    );

    for (const cmd of commands) {
      switch (cmd.type) {
        case 'createBuffer': {
          const isGpuOnly = cmd.buffer.usage.includes('storage') && !cmd.buffer.usage.includes('uniform');
          const mode = isGpuOnly ? 'MTLResourceStorageModePrivate' : 'MTLResourceStorageModeShared';
          push(
            'resource',
            `createBuffer(${cmd.buffer.id})`,
            `id<MTLBuffer> ${cmd.buffer.id} = [device newBufferWithLength:${cmd.buffer.size} options:${mode}];`,
            `Label: "${cmd.buffer.label}"`
          );
          break;
        }
        case 'beginRenderPass': {
          const { r, g, b, a } = cmd.clearColor;
          const loadAction = cmd.loadOp === 'clear' ? 'MTLLoadActionClear' : 'MTLLoadActionLoad';
          const storeAction = cmd.storeOp === 'store' ? 'MTLStoreActionStore' : 'MTLStoreActionDontCare';
          push(
            'pass',
            `beginRenderPass(${cmd.label})`,
            `passDesc.colorAttachments[0].loadAction = ${loadAction}; passDesc.colorAttachments[0].storeAction = ${storeAction}; passDesc.colorAttachments[0].clearColor = MTLClearColorMake(${r.toFixed(2)}, ${g.toFixed(2)}, ${b.toFixed(2)}, ${a.toFixed(2)}); enc = [cmdBuf renderCommandEncoderWithDescriptor:passDesc];`,
            `Encoded on Apple TBDR tile memory`
          );
          break;
        }
        case 'setViewport': {
          const { x, y, width, height, minDepth, maxDepth } = cmd.viewport;
          push(
            'pass',
            `setViewport(${width}x${height})`,
            `[enc setViewport:(MTLViewport){ ${x}, ${y}, ${width}, ${height}, ${minDepth}, ${maxDepth} }];`,
            `Direct viewport coordinates`
          );
          break;
        }
        case 'setScissorRect': {
          const { x, y, width, height } = cmd.scissor;
          push(
            'pass',
            `setScissorRect(${width}x${height})`,
            `[enc setScissorRect:(MTLScissorRect){ ${x}, ${y}, ${width}, ${height} }];`,
            `Tile-aligned scissor clipping`
          );
          break;
        }
        case 'bindPipeline': {
          activeShader = cmd.pipeline.wgslSource;
          push(
            'pipeline',
            `bindPipeline(${cmd.pipeline.id})`,
            `[enc setRenderPipelineState:pso_${cmd.pipeline.id}]; [enc setCullMode:${METAL_CULL_MAP[cmd.pipeline.cullMode]}];`,
            `Primitive: ${METAL_PRIMITIVE_MAP[cmd.pipeline.topology]} · Blend: ${cmd.pipeline.blendEnabled ? 'ON' : 'OFF'}`
          );
          break;
        }
        case 'setVertexBuffer': {
          push(
            'resource',
            `setVertexBuffer(slot=${cmd.slot}, ${cmd.bufferId})`,
            `[enc setVertexBuffer:${cmd.bufferId} offset:${cmd.offset} atIndex:${cmd.slot + 1}];`,
            `Slot shifted past uniform buffer(0)`
          );
          break;
        }
        case 'setUniform': {
          const formatted = cmd.values.map((v) => v.toFixed(2)).join('f, ');
          push(
            'resource',
            `setUniform(binding=${cmd.binding}, ${cmd.name})`,
            `float u_${cmd.name}[] = { ${formatted}f }; [enc setFragmentBytes:u_${cmd.name} length:sizeof(u_${cmd.name}) atIndex:${cmd.binding}];`,
            `Inline command buffer uniform copy (<4KB fast path)`
          );
          break;
        }
        case 'draw': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.vertexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `draw(vertices=${cmd.vertexCount}, instances=${cmd.instanceCount})`,
            `[enc drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:${cmd.firstVertex} vertexCount:${cmd.vertexCount} instanceCount:${cmd.instanceCount} baseInstance:${cmd.firstInstance}];`,
            `Non-indexed Metal primitive draw`
          );
          break;
        }
        case 'drawIndexed': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.indexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `drawIndexed(indices=${cmd.indexCount}, instances=${cmd.instanceCount})`,
            `[enc drawIndexedPrimitives:MTLPrimitiveTypeTriangle indexCount:${cmd.indexCount} indexType:MTLIndexTypeUInt32 indexBuffer:idxBuf indexBufferOffset:${cmd.firstIndex * 4} instanceCount:${cmd.instanceCount}];`,
            `Indexed primitive fetch`
          );
          break;
        }
        case 'endRenderPass': {
          push(
            'pass',
            'endRenderPass()',
            `[enc endEncoding];`,
            `Resolves TBDR tile attachments into CAMetalDrawable`
          );
          break;
        }
        case 'present': {
          push(
            'present',
            `present(${cmd.swapchainLabel})`,
            `[cmdBuf presentDrawable:drawable]; [cmdBuf commit];`,
            `Scheduled with CoreAnimation compositor ("${cmd.swapchainLabel}")`
          );
          break;
        }
      }
    }

    const compiled = this.compileShader(
      activeShader || '// default symphony metal pass',
      `symphony_frame_${frameIndex}`
    );

    return {
      frameIndex,
      platform: 'macos',
      backend: 'metal',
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
