/**
 * Real source catalog imported directly via Vite raw loader so the
 * Symphony Architecture & GAL Source Inspector always mirrors the exact
 * TypeScript, native C++20, and C# (.NET 8) files in this repository.
 */

import galTypesSource from './gal/types.ts?raw';
import vulkanBackendSource from './gal/vulkanBackend.ts?raw';
import directx12BackendSource from './gal/directx12Backend.ts?raw';
import metalBackendSource from './gal/metalBackend.ts?raw';
import openglBackendSource from './gal/openglBackend.ts?raw';
import openclBackendSource from './gal/openclBackend.ts?raw';
import orochiBackendSource from './gal/orochiBackend.ts?raw';
import rtxKitBackendSource from './gal/rtxKitBackend.ts?raw';
import webgpuContextSource from './gal/webgpuContext.ts?raw';
import galRouterSource from './gal/galRouter.ts?raw';

import cppHeaderSource from '../../native/cpp/symphony_gal.hpp?raw';
import cppBackendsSource from '../../native/cpp/symphony_backends.cpp?raw';
import cppMainSource from '../../native/cpp/symphony_main.cpp?raw';
import cppCmakeSource from '../../native/cpp/CMakeLists.txt?raw';

import csharpGalSource from '../../native/csharp/SymphonyGal.cs?raw';
import csharpProgramSource from '../../native/csharp/Program.cs?raw';
import csharpProjSource from '../../native/csharp/SymphonyWebKit.csproj?raw';

import rustLibSource from '../../native/rust/src/lib.rs?raw';
import rustCargoSource from '../../native/rust/Cargo.toml?raw';

import flutterGalSource from '../../native/flutter/lib/symphony_gal.dart?raw';
import flutterPubspecSource from '../../native/flutter/pubspec.yaml?raw';

import kotlinGalSource from '../../native/kotlin/SymphonyGal.kt?raw';
import kotlinGradleSource from '../../native/kotlin/build.gradle.kts?raw';

export type SourceLanguageTab =
  | 'cpp'
  | 'csharp'
  | 'rust'
  | 'flutter'
  | 'kotlin'
  | 'typescript';

export interface SourceModuleEntry {
  id: string;
  language: SourceLanguageTab;
  path: string;
  title: string;
  role: string;
  code: string;
}

export const CPP_SOURCE_MODULES: SourceModuleEntry[] = [
  {
    id: 'cpp-header',
    language: 'cpp',
    path: 'native/cpp/symphony_gal.hpp',
    title: 'GAL Core Header & C ABI Exports',
    role: 'Defines std::variant RenderCommand types, IGraphicsBackend, SymphonyGraphicsRouter, and flat C ABI for P/Invoke.',
    code: cppHeaderSource,
  },
  {
    id: 'cpp-backends',
    language: 'cpp',
    path: 'native/cpp/symphony_backends.cpp',
    title: 'All 7 Native Backend Implementations',
    role: 'Implements Vulkan 1.3, DirectX 12, Metal 3, OpenGL 4.6, OpenCL 3.0, AMD Orochi, NVIDIA RTX Kit, and C ABI functions.',
    code: cppBackendsSource,
  },
  {
    id: 'cpp-main',
    language: 'cpp',
    path: 'native/cpp/symphony_main.cpp',
    title: 'Standalone C++20 CLI Entry Point',
    role: 'Detects host OS, initializes WebGPU bridge, and submits a sample render frame through the active backend.',
    code: cppMainSource,
  },
  {
    id: 'cpp-cmake',
    language: 'cpp',
    path: 'native/cpp/CMakeLists.txt',
    title: 'CMake 3.22 Build Configuration',
    role: 'Builds the shared symphony_gal library and CLI target across Windows, macOS, and Linux.',
    code: cppCmakeSource,
  },
];

export const CSHARP_SOURCE_MODULES: SourceModuleEntry[] = [
  {
    id: 'cs-gal',
    language: 'csharp',
    path: 'native/csharp/SymphonyGal.cs',
    title: 'Symphony GAL (.NET 8 + P/Invoke)',
    role: 'Strongly-typed C# 12 records, all 7 managed backends, WebGPU initialization, and LibraryImport bindings to C++.',
    code: csharpGalSource,
  },
  {
    id: 'cs-program',
    language: 'csharp',
    path: 'native/csharp/Program.cs',
    title: 'C# Host Bootstrap (Program.cs)',
    role: 'Demonstrates OS detection, WebGPU initialization, and frame command submission from .NET 8.',
    code: csharpProgramSource,
  },
  {
    id: 'cs-proj',
    language: 'csharp',
    path: 'native/csharp/SymphonyWebKit.csproj',
    title: '.NET 8 Project File',
    role: 'Configures net8.0 target framework, nullable reference types, and unsafe interop support.',
    code: csharpProjSource,
  },
];

export const RUST_SOURCE_MODULES: SourceModuleEntry[] = [
  {
    id: 'rs-lib',
    language: 'rust',
    path: 'native/rust/src/lib.rs',
    title: 'Symphony GAL Crate (Rust 2021)',
    role: 'Zero-cost enums, GraphicsBackend trait, all 7 backends, WebGPU bridge initialization, and unit tests.',
    code: rustLibSource,
  },
  {
    id: 'rs-cargo',
    language: 'rust',
    path: 'native/rust/Cargo.toml',
    title: 'Cargo Package Manifest',
    role: 'Defines the symphony-gal crate metadata, library targets, and Rust 2021 edition.',
    code: rustCargoSource,
  },
];

export const FLUTTER_SOURCE_MODULES: SourceModuleEntry[] = [
  {
    id: 'dart-gal',
    language: 'flutter',
    path: 'native/flutter/lib/symphony_gal.dart',
    title: 'Flutter / Dart 3 GAL & Widget Shell',
    role: 'Sealed command classes, cross-platform SymphonyGraphicsRouter, WebGPU init, and SymphonyGalView widget.',
    code: flutterGalSource,
  },
  {
    id: 'dart-pubspec',
    language: 'flutter',
    path: 'native/flutter/pubspec.yaml',
    title: 'Flutter Package Manifest',
    role: 'Declares Dart SDK constraint and Flutter framework configuration for Symphony Web Kit.',
    code: flutterPubspecSource,
  },
];

export const KOTLIN_SOURCE_MODULES: SourceModuleEntry[] = [
  {
    id: 'kt-gal',
    language: 'kotlin',
    path: 'native/kotlin/SymphonyGal.kt',
    title: 'Kotlin 2.0 GAL & Host Entry Point',
    role: 'Sealed RenderCommand hierarchy, all 7 backend implementations, WebGPU bootstrap, and main() demo.',
    code: kotlinGalSource,
  },
  {
    id: 'kt-gradle',
    language: 'kotlin',
    path: 'native/kotlin/build.gradle.kts',
    title: 'Gradle Kotlin DSL Build Script',
    role: 'Configures Kotlin/JVM 2.0 toolchain and application entry point for SymphonyGalKt.',
    code: kotlinGradleSource,
  },
];

export const GAL_SOURCE_MODULES: SourceModuleEntry[] = [
  {
    id: 'types',
    language: 'typescript',
    path: 'src/engine/gal/types.ts',
    title: 'GAL Core Types & OS Resolver',
    role: 'Defines platform-neutral RenderCommand unions, SwapchainConfig, AdapterInfo, and OS-to-backend routing.',
    code: galTypesSource,
  },
  {
    id: 'vulkan',
    language: 'typescript',
    path: 'src/engine/gal/vulkanBackend.ts',
    title: 'Vulkan 1.3 Backend (Windows / Linux)',
    role: 'Translates abstract GAL commands into Vulkan API calls and lowers WGSL modules to SPIR-V disassembly.',
    code: vulkanBackendSource,
  },
  {
    id: 'directx12',
    language: 'typescript',
    path: 'src/engine/gal/directx12Backend.ts',
    title: 'DirectX 12 Ultimate Backend (Windows)',
    role: 'Routes GAL commands through ID3D12GraphicsCommandList and DXGI 1.6 swapchains with HLSL SM 6.6 output.',
    code: directx12BackendSource,
  },
  {
    id: 'metal',
    language: 'typescript',
    path: 'src/engine/gal/metalBackend.ts',
    title: 'Metal 3 Backend (macOS)',
    role: 'Encodes abstract GAL commands for CAMetalLayer / MTLRenderCommandEncoder and emits MSL 3.2 shaders.',
    code: metalBackendSource,
  },
  {
    id: 'opengl',
    language: 'typescript',
    path: 'src/engine/gal/openglBackend.ts',
    title: 'OpenGL 4.6 Core Backend (Cross-Platform)',
    role: 'Emits explicit OpenGL Core Profile state/draw calls (WGL, EGL, CGL) and lowers WGSL to GLSL 460.',
    code: openglBackendSource,
  },
  {
    id: 'opencl',
    language: 'typescript',
    path: 'src/engine/gal/openclBackend.ts',
    title: 'OpenCL 3.0 Compute Backend (Cross-Platform)',
    role: 'Dispatches 2D NDRange compute kernels over cl_command_queue and lowers WGSL into OpenCL C.',
    code: openclBackendSource,
  },
  {
    id: 'orochi',
    language: 'typescript',
    path: 'src/engine/gal/orochiBackend.ts',
    title: 'AMD Orochi Backend (Windows / Linux)',
    role: 'Dynamically loads AMD HIP or NVIDIA CUDA at runtime with zero compile-time vendor linking.',
    code: orochiBackendSource,
  },
  {
    id: 'rtxkit',
    language: 'typescript',
    path: 'src/engine/gal/rtxKitBackend.ts',
    title: 'NVIDIA RTX Kit Backend (Windows / Linux)',
    role: 'Integrates RTX Mega Geometry, RTXDI, RTXGI, Slang neural shading, and NRD denoising.',
    code: rtxKitBackendSource,
  },
  {
    id: 'webgpu',
    language: 'typescript',
    path: 'src/engine/gal/webgpuContext.ts',
    title: 'WebGPU Context Initializer',
    role: 'Attempts native navigator.gpu adapter/device acquisition with fallback to the active GAL backend bridge.',
    code: webgpuContextSource,
  },
  {
    id: 'router',
    language: 'typescript',
    path: 'src/engine/gal/galRouter.ts',
    title: 'SymphonyGraphicsRouter',
    role: 'Coordinates OS and API backend switching, swapchain reconfiguration, and frame command buffer submission.',
    code: galRouterSource,
  },
];

export function getSourceModulesByLanguage(lang: SourceLanguageTab): SourceModuleEntry[] {
  switch (lang) {
    case 'cpp':
      return CPP_SOURCE_MODULES;
    case 'csharp':
      return CSHARP_SOURCE_MODULES;
    case 'rust':
      return RUST_SOURCE_MODULES;
    case 'flutter':
      return FLUTTER_SOURCE_MODULES;
    case 'kotlin':
      return KOTLIN_SOURCE_MODULES;
    case 'typescript':
      return GAL_SOURCE_MODULES;
  }
}
