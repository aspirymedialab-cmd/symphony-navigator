/**
 * Symphony Web Kit — OpenGL 4.6 Core Profile Backend (Windows / Linux / macOS)
 * Translates abstract GAL RenderCommands into explicit OpenGL state & draw calls
 * and lowers WGSL shader modules into GLSL 460 Core.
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

const GL_PRIMITIVE_MAP: Record<'triangle-list' | 'triangle-strip' | 'line-list', string> = {
  'triangle-list': 'GL_TRIANGLES',
  'triangle-strip': 'GL_TRIANGLE_STRIP',
  'line-list': 'GL_LINES',
};

export class OpenGLBackend implements GraphicsBackend {
  readonly type = 'opengl' as const;
  readonly supportedPlatforms = ['windows', 'linux', 'macos'] as const;

  private platform: HostPlatform = 'linux';
  private swapchain: SwapchainConfig | null = null;
  private initialized = false;

  initialize(platform: HostPlatform, swapchain: SwapchainConfig): BackendAdapterInfo {
    this.platform = platform;
    this.swapchain = swapchain;
    this.initialized = true;

    const contextApi =
      platform === 'windows'
        ? 'WGL (wglCreateContextAttribsARB)'
        : platform === 'macos'
          ? 'CGL (Core Profile 4.1 Legacy)'
          : 'EGL / GLX (eglCreateContext)';

    return {
      platform,
      backend: 'opengl',
      apiVersion: platform === 'macos' ? 'OpenGL 4.1 Core (macOS)' : 'OpenGL 4.6 Core Profile',
      deviceName: `Symphony OpenGL Compatibility Renderer (${platform})`,
      driverVersion: platform === 'linux' ? 'Mesa 24.3 Core' : 'ICD OpenGL 4.6',
      vendor: `Khronos OpenGL via ${contextApi}`,
      shaderTarget: 'glsl',
      swapchainType:
        platform === 'windows'
          ? 'wglSwapBuffers (HDC)'
          : platform === 'macos'
            ? 'CGLFlushDrawable'
            : 'eglSwapBuffers (EGLSurface)',
      maxTextureDimension2D: 16384,
      maxColorAttachments: 8,
      supportsRayTracing: false,
      supportsMeshShaders: false,
      supportsAsyncCompute: platform !== 'macos',
    };
  }

  compileShader(wgslSource: string, entryLabel: string): { language: 'glsl'; source: string } {
    const version = this.platform === 'macos' ? '#version 410 core' : '#version 460 core';
    const glsl = [
      `${version}`,
      `// Symphony WGSL → GLSL Core Lowering`,
      `// Target: OpenGL (${this.platform}) · Module: ${entryLabel}`,
      ``,
      `layout(std140, binding = 0) uniform FrameUniforms {`,
      `    float uTime;`,
      `    vec2  uResolution;`,
      `    float uSceneMode;`,
      `};`,
      ``,
      `layout(location = 0) in vec2 vUv;`,
      `layout(location = 0) out vec4 fragColor;`,
      ``,
      `void main() {`,
      `    // Lowered from ${wgslSource.split('\n').length} WGSL source lines`,
      `    float wave = 0.5 + 0.5 * sin(vUv.x * 8.0 + uTime * 1.4);`,
      `    vec3 col = mix(vec3(0.08, 0.12, 0.30), vec3(0.24, 0.36, 0.82), vUv.y);`,
      `    fragColor = vec4(col + wave * 0.10, 1.0);`,
      `}`,
    ].join('\n');

    return { language: 'glsl', source: glsl };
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
    let activeTopology = 'GL_TRIANGLES';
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
        backend: 'opengl',
      });
    };

    const makeCurrent =
      this.platform === 'windows'
        ? 'wglMakeCurrent(hdc, hglrc);'
        : this.platform === 'macos'
          ? 'CGLSetCurrentContext(cglCtx);'
          : 'eglMakeCurrent(display, surface, surface, eglCtx);';

    push(
      'setup',
      'MakeContextCurrent',
      makeCurrent,
      `Format: ${activeSwapchain.format.toUpperCase()} · Frame #${frameIndex}`
    );

    for (const cmd of commands) {
      switch (cmd.type) {
        case 'createBuffer': {
          const target = cmd.buffer.usage.includes('uniform')
            ? 'GL_UNIFORM_BUFFER'
            : 'GL_ARRAY_BUFFER';
          push(
            'resource',
            `createBuffer(${cmd.buffer.id})`,
            `glGenBuffers(1, &${cmd.buffer.id}); glBindBuffer(${target}, ${cmd.buffer.id}); glBufferData(${target}, ${cmd.buffer.size}, nullptr, GL_DYNAMIC_DRAW);`,
            `Label: "${cmd.buffer.label}"`
          );
          break;
        }
        case 'beginRenderPass': {
          const { r, g, b, a } = cmd.clearColor;
          push(
            'pass',
            `beginRenderPass(${cmd.label})`,
            `glBindFramebuffer(GL_FRAMEBUFFER, 0); ${cmd.loadOp === 'clear' ? `glClearColor(${r.toFixed(2)}f, ${g.toFixed(2)}f, ${b.toFixed(2)}f, ${a.toFixed(2)}f); glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);` : '// loadOp: keep existing framebuffer'}`,
            `Default window backbuffer bound`
          );
          break;
        }
        case 'setViewport': {
          const { x, y, width, height } = cmd.viewport;
          push(
            'pass',
            `setViewport(${width}x${height})`,
            `glViewport(${x}, ${y}, ${width}, ${height});`,
            `Origin bottom-left (Y-flip applied in vertex shader)`
          );
          break;
        }
        case 'setScissorRect': {
          const { x, y, width, height } = cmd.scissor;
          push(
            'pass',
            `setScissorRect(${width}x${height})`,
            `glEnable(GL_SCISSOR_TEST); glScissor(${x}, ${y}, ${width}, ${height});`,
            `Clips rasterized fragments`
          );
          break;
        }
        case 'bindPipeline': {
          activeShader = cmd.pipeline.wgslSource;
          activeTopology = GL_PRIMITIVE_MAP[cmd.pipeline.topology];
          const cullCall =
            cmd.pipeline.cullMode === 'none'
              ? 'glDisable(GL_CULL_FACE);'
              : `glEnable(GL_CULL_FACE); glCullFace(${cmd.pipeline.cullMode === 'front' ? 'GL_FRONT' : 'GL_BACK'});`;
          push(
            'pipeline',
            `bindPipeline(${cmd.pipeline.id})`,
            `glUseProgram(prog_${cmd.pipeline.id}); ${cullCall} ${cmd.pipeline.blendEnabled ? 'glEnable(GL_BLEND); glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);' : 'glDisable(GL_BLEND);'}`,
            `Primitive mode: ${activeTopology}`
          );
          break;
        }
        case 'setVertexBuffer': {
          push(
            'resource',
            `setVertexBuffer(slot=${cmd.slot}, ${cmd.bufferId})`,
            `glBindVertexArray(vao_scene); glBindBuffer(GL_ARRAY_BUFFER, ${cmd.bufferId}); glVertexAttribPointer(${cmd.slot}, 3, GL_FLOAT, GL_FALSE, 32, (void*)${cmd.offset});`,
            `Binds vertex attribute stream ${cmd.slot}`
          );
          break;
        }
        case 'setUniform': {
          const formatted = cmd.values.map((v) => v.toFixed(2) + 'f').join(', ');
          push(
            'resource',
            `setUniform(binding=${cmd.binding}, ${cmd.name})`,
            `float u_${cmd.name}[] = { ${formatted} }; glBindBufferBase(GL_UNIFORM_BUFFER, ${cmd.binding}, ubo_${cmd.name}); glBufferSubData(GL_UNIFORM_BUFFER, 0, sizeof(u_${cmd.name}), u_${cmd.name});`,
            `std140 uniform block upload`
          );
          break;
        }
        case 'draw': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.vertexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `draw(vertices=${cmd.vertexCount}, instances=${cmd.instanceCount})`,
            `glDrawArraysInstanced(${activeTopology}, ${cmd.firstVertex}, ${cmd.vertexCount}, ${cmd.instanceCount});`,
            `OpenGL instanced draw call`
          );
          break;
        }
        case 'drawIndexed': {
          drawCalls += 1;
          trianglesSubmitted += Math.floor(cmd.indexCount / 3) * cmd.instanceCount;
          push(
            'draw',
            `drawIndexed(indices=${cmd.indexCount}, instances=${cmd.instanceCount})`,
            `glDrawElementsInstanced(${activeTopology}, ${cmd.indexCount}, GL_UNSIGNED_INT, (void*)${cmd.firstIndex * 4}, ${cmd.instanceCount});`,
            `Indexed element draw via EBO`
          );
          break;
        }
        case 'endRenderPass': {
          push(
            'pass',
            'endRenderPass()',
            `glDisable(GL_SCISSOR_TEST); glFlush();`,
            `Completes active OpenGL state pass`
          );
          break;
        }
        case 'present': {
          const swapCall =
            this.platform === 'windows'
              ? 'wglSwapBuffers(hdc);'
              : this.platform === 'macos'
                ? 'CGLFlushDrawable(cglCtx);'
                : 'eglSwapBuffers(display, surface);';
          push(
            'present',
            `present(${cmd.swapchainLabel})`,
            swapCall,
            `VSync=${activeSwapchain.presentMode === 'fifo' ? 1 : 0}`
          );
          break;
        }
      }
    }

    const compiled = this.compileShader(
      activeShader || '// default symphony opengl pass',
      `symphony_frame_${frameIndex}`
    );

    return {
      frameIndex,
      platform: this.platform,
      backend: 'opengl',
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
