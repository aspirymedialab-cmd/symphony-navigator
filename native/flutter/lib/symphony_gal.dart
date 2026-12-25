// Symphony Web Kit — Flutter / Dart 3 Graphics Abstraction Layer
// Routes platform-neutral rendering & compute commands across:
//   Vulkan 1.3 · DirectX 12 · Metal 3 · OpenGL 4.6 · OpenCL 3.0
//   AMD Orochi (HIP/CUDA) · NVIDIA RTX Kit · WebGPU

import 'dart:io' show Platform;
import 'package:flutter/material.dart';

enum HostPlatform { windows, linux, macos }

enum NativeBackendType {
  vulkan,
  metal,
  directx12,
  opengl,
  opencl,
  orochi,
  rtxkit,
}

class SwapchainConfig {
  final int width;
  final int height;
  final String format;
  final String presentMode;
  final int frameCount;

  const SwapchainConfig({
    this.width = 1280,
    this.height = 720,
    this.format = 'bgra8unorm',
    this.presentMode = 'fifo',
    this.frameCount = 3,
  });
}

class AdapterInfo {
  final HostPlatform platform;
  final NativeBackendType backend;
  final String apiVersion;
  final String shaderTarget;
  final String swapchainType;

  const AdapterInfo({
    required this.platform,
    required this.backend,
    required this.apiVersion,
    required this.shaderTarget,
    required this.swapchainType,
  });
}

sealed class RenderCommand {
  const RenderCommand();
}

final class CreateBufferCommand extends RenderCommand {
  final String id;
  final int sizeBytes;
  const CreateBufferCommand(this.id, this.sizeBytes);
}

final class BeginRenderPassCommand extends RenderCommand {
  final String label;
  const BeginRenderPassCommand(this.label);
}

final class DrawCommand extends RenderCommand {
  final int vertexCount;
  final int instanceCount;
  const DrawCommand(this.vertexCount, {this.instanceCount = 1});
}

final class PresentCommand extends RenderCommand {
  final String swapchainLabel;
  const PresentCommand(this.swapchainLabel);
}

HostPlatform detectHostPlatform() {
  if (Platform.isWindows) return HostPlatform.windows;
  if (Platform.isMacOS) return HostPlatform.macos;
  return HostPlatform.linux;
}

List<NativeBackendType> supportedBackendsFor(HostPlatform platform) => switch (platform) {
      HostPlatform.windows => const [
          NativeBackendType.vulkan,
          NativeBackendType.directx12,
          NativeBackendType.opengl,
          NativeBackendType.opencl,
          NativeBackendType.orochi,
          NativeBackendType.rtxkit,
        ],
      HostPlatform.linux => const [
          NativeBackendType.vulkan,
          NativeBackendType.opengl,
          NativeBackendType.opencl,
          NativeBackendType.orochi,
          NativeBackendType.rtxkit,
        ],
      HostPlatform.macos => const [
          NativeBackendType.metal,
          NativeBackendType.opengl,
          NativeBackendType.opencl,
        ],
    };

class SymphonyGraphicsRouter {
  HostPlatform platform;
  late NativeBackendType backend;
  SwapchainConfig swapchain;
  int _frameIndex = 0;

  SymphonyGraphicsRouter({
    HostPlatform? platform,
    this.swapchain = const SwapchainConfig(),
  }) : platform = platform ?? detectHostPlatform() {
    backend = this.platform == HostPlatform.macos
        ? NativeBackendType.metal
        : NativeBackendType.vulkan;
  }

  AdapterInfo get adapterInfo => switch (backend) {
        NativeBackendType.vulkan => AdapterInfo(
            platform: platform,
            backend: backend,
            apiVersion: 'Vulkan 1.3.296',
            shaderTarget: 'SPIR-V IR',
            swapchainType: 'VkSwapchainKHR',
          ),
        NativeBackendType.directx12 => const AdapterInfo(
            platform: HostPlatform.windows,
            backend: NativeBackendType.directx12,
            apiVersion: 'DirectX 12 Ultimate (FL 12_2)',
            shaderTarget: 'HLSL SM 6.6',
            swapchainType: 'IDXGISwapChain4',
          ),
        NativeBackendType.metal => const AdapterInfo(
            platform: HostPlatform.macos,
            backend: NativeBackendType.metal,
            apiVersion: 'Metal 3.2 (Apple Silicon)',
            shaderTarget: 'MSL 3.2',
            swapchainType: 'CAMetalLayer',
          ),
        NativeBackendType.opengl => AdapterInfo(
            platform: platform,
            backend: backend,
            apiVersion: 'OpenGL 4.6 Core',
            shaderTarget: 'GLSL 460 Core',
            swapchainType: 'GLFramebuffer',
          ),
        NativeBackendType.opencl => AdapterInfo(
            platform: platform,
            backend: backend,
            apiVersion: 'OpenCL 3.0 ICD',
            shaderTarget: 'OpenCL C Kernel',
            swapchainType: 'cl_mem image2d_t',
          ),
        NativeBackendType.orochi => AdapterInfo(
            platform: platform,
            backend: backend,
            apiVersion: 'AMD Orochi 2.0 (HIP + CUDA)',
            shaderTarget: 'HIP / CUDA (Orochi)',
            swapchainType: 'oroDeviceptr',
          ),
        NativeBackendType.rtxkit => AdapterInfo(
            platform: platform,
            backend: backend,
            apiVersion: 'NVIDIA RTX Kit (RTXDI/RTXGI/NRD)',
            shaderTarget: 'Slang (RTX Neural)',
            swapchainType: 'NRD REBLUR Output',
          ),
      };

  List<String> submitFrame(List<RenderCommand> commands) {
    _frameIndex += 1;
    final info = adapterInfo;
    return [
      '[${info.apiVersion}] Frame #$_frameIndex (${swapchain.width}x${swapchain.height})',
      for (final cmd in commands)
        switch (cmd) {
          CreateBufferCommand(:final id, :final sizeBytes) => 'CreateBuffer($id, $sizeBytes)',
          BeginRenderPassCommand(:final label) => 'BeginRenderPass($label)',
          DrawCommand(:final vertexCount, :final instanceCount) =>
            'Draw($vertexCount verts, $instanceCount inst) -> ${info.shaderTarget}',
          PresentCommand(:final swapchainLabel) => 'Present($swapchainLabel)',
        },
    ];
  }
}

class SymphonyGalView extends StatefulWidget {
  const SymphonyGalView({super.key});

  @override
  State<SymphonyGalView> createState() => _SymphonyGalViewState();
}

class _SymphonyGalViewState extends State<SymphonyGalView> {
  final SymphonyGraphicsRouter _router = SymphonyGraphicsRouter();
  List<String> _trace = const [];

  @override
  void initState() {
    super.initState();
    _submit();
  }

  void _submit() {
    setState(() {
      _trace = _router.submitFrame(const [
        CreateBufferCommand('vbo_symphony_scene', 12288),
        BeginRenderPassCommand('SymphonyPrimaryPass'),
        DrawCommand(384),
        PresentCommand('PrimarySwapchain'),
      ]);
    });
  }

  @override
  Widget build(BuildContext context) {
    final supported = supportedBackendsFor(_router.platform);
    return Scaffold(
      appBar: AppBar(title: const Text('Symphony Web Kit · Flutter')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              children: [
                for (final b in supported)
                  ChoiceChip(
                    label: Text(b.name.toUpperCase()),
                    selected: _router.backend == b,
                    onSelected: (_) {
                      _router.backend = b;
                      _submit();
                    },
                  ),
              ],
            ),
            const SizedBox(height: 16),
            Text('API: ${_router.adapterInfo.apiVersion}'),
            Text('Shader: ${_router.adapterInfo.shaderTarget}'),
            const SizedBox(height: 12),
            Expanded(
              child: ListView.builder(
                itemCount: _trace.length,
                itemBuilder: (_, i) => Text(_trace[i]),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
