// Symphony Web Kit — Kotlin 2.0 Graphics Abstraction Layer (JVM / Android / Multiplatform)
// Routes platform-neutral rendering & compute commands across:
//   Vulkan 1.3 · DirectX 12 · Metal 3 · OpenGL 4.6 · OpenCL 3.0
//   AMD Orochi (HIP/CUDA) · NVIDIA RTX Kit · WebGPU

package dev.symphony.webkit.gal

enum class HostPlatform { WINDOWS, LINUX, MACOS }

enum class NativeBackendType {
    VULKAN,
    METAL,
    DIRECTX12,
    OPENGL,
    OPENCL,
    OROCHI,
    RTXKIT,
}

data class SwapchainConfig(
    val width: Int = 1280,
    val height: Int = 720,
    val format: String = "bgra8unorm",
    val presentMode: String = "fifo",
    val frameCount: Int = 3,
)

data class AdapterInfo(
    val platform: HostPlatform,
    val backend: NativeBackendType,
    val apiVersion: String,
    val shaderTarget: String,
    val swapchainType: String,
    val supportsRayTracing: Boolean,
    val supportsAsyncCompute: Boolean,
)

data class WebGpuContextState(
    val initialized: Boolean,
    val platform: HostPlatform,
    val bridgedBackend: NativeBackendType,
    val preferredFormat: String,
    val adapterDescription: String,
)

sealed class RenderCommand {
    data class CreateBuffer(val id: String, val sizeBytes: Long) : RenderCommand()
    data class BeginRenderPass(val label: String, val r: Float, val g: Float, val b: Float, val a: Float) : RenderCommand()
    data class SetViewport(val width: Int, val height: Int) : RenderCommand()
    data class BindPipeline(val id: String, val wireframe: Boolean = false) : RenderCommand()
    data class Draw(val vertexCount: Int, val instanceCount: Int = 1) : RenderCommand()
    data object EndRenderPass : RenderCommand()
    data class Present(val swapchainLabel: String) : RenderCommand()
}

fun detectHostPlatform(): HostPlatform {
    val os = System.getProperty("os.name").lowercase()
    return when {
        "win" in os -> HostPlatform.WINDOWS
        "mac" in os || "darwin" in os -> HostPlatform.MACOS
        else -> HostPlatform.LINUX
    }
}

fun supportedBackends(platform: HostPlatform): List<NativeBackendType> = when (platform) {
    HostPlatform.WINDOWS -> listOf(
        NativeBackendType.VULKAN,
        NativeBackendType.DIRECTX12,
        NativeBackendType.OPENGL,
        NativeBackendType.OPENCL,
        NativeBackendType.OROCHI,
        NativeBackendType.RTXKIT,
    )
    HostPlatform.LINUX -> listOf(
        NativeBackendType.VULKAN,
        NativeBackendType.OPENGL,
        NativeBackendType.OPENCL,
        NativeBackendType.OROCHI,
        NativeBackendType.RTXKIT,
    )
    HostPlatform.MACOS -> listOf(
        NativeBackendType.METAL,
        NativeBackendType.OPENGL,
        NativeBackendType.OPENCL,
    )
}

class SymphonyGraphicsRouter(
    var platform: HostPlatform = detectHostPlatform(),
    var swapchain: SwapchainConfig = SwapchainConfig(),
) {
    var backendType: NativeBackendType =
        if (platform == HostPlatform.MACOS) NativeBackendType.METAL else NativeBackendType.VULKAN
        private set

    private var frameCounter: Long = 0

    val adapterInfo: AdapterInfo
        get() = when (backendType) {
            NativeBackendType.VULKAN -> AdapterInfo(platform, backendType, "Vulkan 1.3.296", "SPIR-V IR", "VkSwapchainKHR", true, true)
            NativeBackendType.DIRECTX12 -> AdapterInfo(HostPlatform.WINDOWS, backendType, "DirectX 12 Ultimate", "HLSL SM 6.6", "IDXGISwapChain4", true, true)
            NativeBackendType.METAL -> AdapterInfo(HostPlatform.MACOS, backendType, "Metal 3.2", "MSL 3.2", "CAMetalLayer", true, true)
            NativeBackendType.OPENGL -> AdapterInfo(platform, backendType, "OpenGL 4.6 Core", "GLSL 460 Core", "GLFramebuffer", false, platform != HostPlatform.MACOS)
            NativeBackendType.OPENCL -> AdapterInfo(platform, backendType, "OpenCL 3.0 ICD", "OpenCL C Kernel", "cl_mem image2d_t", false, true)
            NativeBackendType.OROCHI -> AdapterInfo(platform, backendType, "AMD Orochi 2.0 (HIP + CUDA)", "HIP / CUDA (Orochi)", "oroDeviceptr", true, true)
            NativeBackendType.RTXKIT -> AdapterInfo(platform, backendType, "NVIDIA RTX Kit (RTXDI/RTXGI/NRD)", "Slang (RTX Neural)", "NRD REBLUR Output", true, true)
        }

    fun setBackend(next: NativeBackendType): AdapterInfo {
        require(next in supportedBackends(platform)) { "$next is not supported on $platform" }
        backendType = next
        return adapterInfo
    }

    fun initializeWebGpu(highPerformance: Boolean = true): WebGpuContextState {
        val profile = if (highPerformance) "high-performance" else "low-power"
        val format = if (backendType == NativeBackendType.METAL || backendType == NativeBackendType.DIRECTX12) {
            "bgra8unorm"
        } else {
            "rgba8unorm"
        }
        return WebGpuContextState(
            initialized = true,
            platform = platform,
            bridgedBackend = backendType,
            preferredFormat = format,
            adapterDescription = "Symphony WebGPU ($profile) -> ${adapterInfo.apiVersion}",
        )
    }

    fun submitFrame(commands: List<RenderCommand>): List<String> {
        frameCounter += 1
        val info = adapterInfo
        val trace = mutableListOf("[${info.apiVersion}] Frame #$frameCounter (${swapchain.width}x${swapchain.height})")
        for (cmd in commands) {
            trace += when (cmd) {
                is RenderCommand.CreateBuffer -> "CreateBuffer(${cmd.id}, ${cmd.sizeBytes} bytes)"
                is RenderCommand.BeginRenderPass -> "BeginRenderPass(${cmd.label})"
                is RenderCommand.SetViewport -> "SetViewport(${cmd.width}x${cmd.height})"
                is RenderCommand.BindPipeline -> "BindPipeline(${cmd.id}, wireframe=${cmd.wireframe})"
                is RenderCommand.Draw -> when (backendType) {
                    NativeBackendType.VULKAN -> "vkCmdDraw(cmdBuf, ${cmd.vertexCount}, ${cmd.instanceCount}, 0, 0);"
                    NativeBackendType.DIRECTX12 -> "cmdList->DrawInstanced(${cmd.vertexCount}, ${cmd.instanceCount}, 0, 0);"
                    NativeBackendType.METAL -> "[enc drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:${cmd.vertexCount}];"
                    NativeBackendType.OROCHI -> "oroModuleLaunchKernel(fn, ${(swapchain.width + 15) / 16}, ${(swapchain.height + 15) / 16}, 1, 16, 16, 1, 0, stream, args, nullptr);"
                    NativeBackendType.RTXKIT -> "rtxCtx->DispatchRays(${swapchain.width}, ${swapchain.height}, 1); nrd::Denoise(REBLUR);"
                    else -> "Dispatch(${cmd.vertexCount} verts, ${info.shaderTarget})"
                }
                RenderCommand.EndRenderPass -> "EndRenderPass()"
                is RenderCommand.Present -> "Present(${cmd.swapchainLabel})"
            }
        }
        return trace
    }
}

fun main() {
    val router = SymphonyGraphicsRouter()
    val gpu = router.initializeWebGpu()
    println("Symphony Web Kit GAL (Kotlin 2.0)")
    println("WebGPU: ${gpu.adapterDescription}")
    router.submitFrame(
        listOf(
            RenderCommand.CreateBuffer("vbo_symphony_scene", 12288),
            RenderCommand.BeginRenderPass("SymphonyPrimaryPass", 0.04f, 0.09f, 0.16f, 1.0f),
            RenderCommand.SetViewport(1280, 720),
            RenderCommand.BindPipeline("symphony_pbr_pso"),
            RenderCommand.Draw(384, 1),
            RenderCommand.EndRenderPass,
            RenderCommand.Present(router.adapterInfo.swapchainType),
        )
    ).forEach(::println)
}
