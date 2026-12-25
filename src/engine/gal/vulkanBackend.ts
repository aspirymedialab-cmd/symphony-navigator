/**
 * Symphony Web Kit — Vulkan 1.3 Backend (Windows & Linux)
 * Translates abstract GAL RenderCommands into explicit Vulkan API calls
 * and emits SPIR-V disassembly previews from WGSL input modules.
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

const VULKAN_FORMAT_MAP: Record<SwapchainConfig['format'], string> = {
  bgra8unorm: 'VK_FORMAT_B8G8R8A8_UNORM',
  rgba8unorm: 'VK_FORMAT_R8G8B8A8_UNORM',
  rgba16float: 'VK_FORMAT_R16G16B16A16_SFLOAT',
  'depth24plus-stencil8': 'VK_FORMAT_D24_UNORM_S8_UINT',
  depth32float: 'VK_FORMAT_D32_SFLOAT',
};

const VULKAN_PRESENT_MAP: Record<SwapchainConfig['presentMode'], string> = {
  fifo: 'VK_PRESENT_MODE_FIFO_KHR',
  mailbox: 'VK_PRESENT_MODE_MAILBOX_KHR',
  immediate: 'VK_PRESENT_MODE_IMMEDIATE_KHR',
};

const VULKAN_USAGE_MAP: Record<string, string> = {
  vertex: 'VK_BUFFER_USAGE_VERTEX_BUFFER_BIT',
  index: 'VK_BUFFER_USAGE_INDEX_BUFFER_BIT',
  uniform: 'VK_BUFFER_USAGE_UNIFORM_BUFFER_BIT',
  storage: 'VK_BUFFER_USAGE_STORAGE_BUFFER_BIT',
  'copy-src': 'VK_BUFFER_USAGE_TRANSFER_SRC_BIT',
  'copy-dst': 'VK_BUFFER_USAGE_TRANSFER_DST_BIT',
};

export class VulkanBackend implements GraphicsBackend {
  readonly type = 'vulkan' as const;
  readonly supportedPlatforms = ['windows', 'linux'] as const;

  private platform: HostPlatform = 'linux';
  private swapchain: SwapchainConfig | null = null;
  private initialized = false;
  private deviceHandle = '0xVK_DEV_01';

  initialize(platform: HostPlatform, swapchain: SwapchainConfig): BackendAdapterInfo {
    this.platform = platform === 'macos' ? 'linux' : platform;
    this.swapchain = swapchain;
    this.initialized = true;
    this.deviceHandle = this.platform === 'windows' ? '0xVK_WIN32_01' : '0xVK_WAYLAND_01';

    return {
      platform: this.platform,
      backend: 'vulkan',
      apiVersion: 'Vulkan 1.3.296',
      deviceName:
        this.platform === 'windows'
          ? 'Symphony Vulkan ICD (Win32 Surface)'
          : 'Symphony Vulkan ICD (Wayland / XCB Surface)',
      driverVersion: this.platform === 'windows' ? '24.11.2 WHQL' : 'Mesa 24.3.1 RADV',
      vendor: this.platform === 'windows' ? 'AMD / NVIDIA / Intel via VK_KHR_win32_surface' : 'Mesa / Khronos VK_KHR_wayland_surface',
      shaderTarget: 'spirv',
      swapchainType: this.platform === 'windows' ? 'VkSwapchainKHR (VK_KHR_win32_surface)' : 'VkSwapchainKHR (VK_KHR_wayland_surface)',
      maxTextureDimension2D: 16384,
      maxColorAttachments: 8,
      supportsRayTracing: true,
      supportsMeshShaders: true,
      supportsAsyncCompute: true,
    };
  }

  compileShader(wgslSource: string, entryLabel: string): { language: 'spirv'; source: string } {
    const hasCompute = wgslSource.includes('@compute');
    const execModel = hasCompute ? 'GLCompute' : 'Fragment';
    const spirv = [
      `; Symphony WGSL → SPIR-V (Naga/Tint Compatible Lowering)`,
      `; Target: Vulkan 1.3 · Module: ${entryLabel}`,
      `OpCapability Shader`,
      `OpCapability VulkanMemoryModel`,
      `OpMemoryModel Logical Vulkan`,
      `OpEntryPoint Vertex %vs_main "vs_main" %gl_Position %out_uv`,
      `OpEntryPoint ${execModel} %fs_main "fs_main" %in_uv %out_color`,
      `OpExecutionMode %fs_main OriginUpperLeft`,
      `OpDecorate %u_frame Block`,
      `OpDecorate %u_frame DescriptorSet 0`,
      `OpDecorate %u_frame Binding 0`,
      `%float       = OpTypeFloat 32`,
      `%v2float     = OpTypeVector %float 2`,
      `%v4float     = OpTypeVector %float 4`,
      `%frame_ubo   = OpTypeStruct %float %v2float %float`,
      `%ptr_ubo     = OpTypePointer Uniform %frame_ubo`,
      `%u_frame     = OpVariable %ptr_ubo Uniform`,
      `; Lowered ${wgslSource.split('\n').length} WGSL lines into validated SPIR-V IR`,
    ].join('\n');

    return { language: 'spirv', source: spirv };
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

    const surfaceExt =
      this.platform === 'windows' ? 'VK_KHR_win32_surface' : 'VK_KHR_wayland_surface';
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
        backend: 'vulkan',
      });
    };

    push(
      'setup',
      'AcquireSwapchainImage',
      `vkAcquireNextImageKHR(${this.deviceHandle}, swapchain, UINT64_MAX, imgAvailSem, VK_NULL_HANDLE, &imageIndex);`,
      `Surface extension: ${surfaceExt} · ${VULKAN_FORMAT_MAP[activeSwapchain.format]}`
    );

    push(
      'setup',
      'BeginCommandBuffer',
      `vkBeginCommandBuffer(cmdBuf[${frameIndex % activeSwapchain.frameCount}], &beginInfo);`,
      `VK_COMMAND_BUFFER_USAGE_ONE_TIME_SUBMIT_BIT`
    );

    for (const cmd of commands) {
      switch (cmd.type) {
        case 'createBuffer': {
          const flags = cmd.buffer.usage.map((u) => VULKAN_USAGE_MAP[u] ?? 'VK_BUFFER_USAGE_VERTEX_BUFFER_BIT').join(' | ');
          push(
            'resource',
            `createBuffer(${cmd.buffer.id})`,
            `vkCreateBuffer(${this.deviceHandle}, &{ sType: VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO, size: ${cmd.buffer.size}, usage: ${flags} }, nullptr, &${cmd.buffer.id});`,
            `Label: ${cmd.buffer.label}`
          );
          break;
        }
        case 'beginRenderPass': {
          const { r, g, b, a } = cmd.clearColor;
          const loadOp = cmd.loadOp === 'clear' ? 'VK_ATTACHMENT_LOAD_OP_CLEAR' : 'VK_ATTACHMENT_LOAD_OP_LOAD';
          push(
            'pass',
            `beginRenderPass(${cmd.label})`,
            `vkCmdBeginRenderPass(cmdBuf, &{ clearValue: { ${r.toFixed(2)}f, ${g.toFixed(2)}f, ${b.toFixed(2)}f, ${a.toFixed(2)}f }, loadOp: ${loadOp} }, VK_SUBPASS_CONTENTS_INLINE);`,
            `Color attachment storeOp: ${cmd.storeOp.toUpperCase()}`
          );
          break;
        }
        case 'setViewport': {
          const { x, y, width, height, minDepth, maxDepth } = cmd.viewport;
          push(
            'pass',
            `setViewport(${width}x${height})`,
            `vkCmdSetViewport(cmdBuf, 0, 1, &{ x: ${x}f, y: ${y}f, width: ${width}f, height: ${height}f, minDepth: ${minDepth}f, maxDepth: ${maxDepth}f });`,
            `Negative height flip disabled for WebGPU NDC parity`
          );
          break;
        }
        case 'setScissorRect': {
          const { x, y, width, height } = cmd.scissor;
          push(
            'pass',
            `setScissorRect(${width}x${height})`,
            `vkCmdSetScissor(cmdBuf, 0, 1, &{ offset: { ${x}, ${y} }, extent: { ${width}, ${height} } });`,
            `Clips rasterizer fragment output`
          );
          break;
        }
        case 'bindPipeline': {
          activeShader = cmd.pipeline.wgslSource;
          push(
            'pipeline',
            `bindPipeline(${cmd.pipeline.id})`,
            `vkCmdBindPipeline(cmdBuf, VK_PIPELINE_BIND_POINT_GRAPHICS, pipe_${cmd.pipeline.id});`,
            `Topology: ${cmd.pipeline.topology} · Cull: ${cmd.pipeline.cullMode} · Blend: ${cmd.pipeline.blendEnabled ? 'ON' : 'OFF'}`
          );
          break;
        }
        case 'setVertexBuffer': {
          push(
            'resource',
            `setVertexBuffer(slot=${cmd.slot}, ${cmd.bufferId})`,
            `vkCmdBindVertexBuffers(cmdBuf, ${cmd.slot}, 1, &${cmd.bufferId}, &offset_${cmd.offset});`,
            `Zero-copy host-visible staging or device-local allocation`
          );
          break;
        }
        case 'setUniform': {
          const formatted = cmd.values.map((v) => v.toFixed(2)).join(', ');
          push(
            'resource',
            `setUniform(binding=${cmd.binding}, ${cmd.name})`,
            `vkCmdPushConstants(cmdBuf, pipeLayout, VK_SHADER_STAGE_ALL_GRAPHICS, 0, ${cmd.values.length * 4}, &[{ ${formatted} }]);`,
            `Fast-path push constant / descriptor set 0 update`
          );
          break;
        }
        case 'draw': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.vertexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `draw(vertices=${cmd.vertexCount}, instances=${cmd.instanceCount})`,
            `vkCmdDraw(cmdBuf, ${cmd.vertexCount}, ${cmd.instanceCount}, ${cmd.firstVertex}, ${cmd.firstInstance});`,
            `Direct non-indexed draw command`
          );
          break;
        }
        case 'drawIndexed': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.indexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `drawIndexed(indices=${cmd.indexCount}, instances=${cmd.instanceCount})`,
            `vkCmdDrawIndexed(cmdBuf, ${cmd.indexCount}, ${cmd.instanceCount}, ${cmd.firstIndex}, ${cmd.baseVertex}, ${cmd.firstInstance});`,
            `Indexed vertex fetch via VkBuffer`
          );
          break;
        }
        case 'endRenderPass': {
          push(
            'pass',
            'endRenderPass()',
            `vkCmdEndRenderPass(cmdBuf);`,
            `Implicit layout transition → VK_IMAGE_LAYOUT_PRESENT_SRC_KHR`
          );
          break;
        }
        case 'present': {
          push(
            'present',
            `present(${cmd.swapchainLabel})`,
            `vkEndCommandBuffer(cmdBuf); vkQueueSubmit(gfxQueue, 1, &submitInfo, frameFence); vkQueuePresentKHR(presentQueue, &{ swapchain: "${cmd.swapchainLabel}", waitSem: renderDoneSem });`,
            `Present mode: ${VULKAN_PRESENT_MAP[activeSwapchain.presentMode]}`
          );
          break;
        }
      }
    }

    const compiled = this.compileShader(
      activeShader || '// default symphony quad pass',
      `symphony_frame_${frameIndex}`
    );

    return {
      frameIndex,
      platform: this.platform,
      backend: 'vulkan',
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
