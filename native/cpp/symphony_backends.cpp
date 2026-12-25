#include "symphony_gal.hpp"

#include <sstream>
#include <stdexcept>
#include <utility>

#if defined(_WIN32)
  #ifndef NOMINMAX
    #define NOMINMAX
  #endif
  #include <windows.h>
#endif

namespace symphony::gal {

namespace {

template <class... Ts>
struct Overloaded : Ts... {
    using Ts::operator()...;
};
template <class... Ts>
Overloaded(Ts...) -> Overloaded<Ts...>;

std::string formatCalls(
    const std::vector<RenderCommand>& commands,
    const std::string& prefix,
    const SwapchainConfig& sc) {
    std::ostringstream out;
    out << prefix << " (" << commands.size() << " cmds, "
        << sc.width << "x" << sc.height << ")";
    return out.str();
}

// ---------------------------------------------------------------------------
// Vulkan 1.3 Backend (Windows / Linux)
// ---------------------------------------------------------------------------
class VulkanBackend final : public IGraphicsBackend {
public:
    NativeBackendType type() const noexcept override { return NativeBackendType::Vulkan; }

    AdapterInfo initialize(HostPlatform platform, const SwapchainConfig&) override {
        platform_ = (platform == HostPlatform::MacOS) ? HostPlatform::Linux : platform;
        return AdapterInfo{
            platform_,
            NativeBackendType::Vulkan,
            "Vulkan 1.3.296",
            platform_ == HostPlatform::Windows
                ? "Symphony Vulkan ICD (VK_KHR_win32_surface)"
                : "Symphony Vulkan ICD (VK_KHR_wayland_surface)",
            "SPIR-V IR",
            "VkSwapchainKHR",
            16384,
            true,
            true,
            true};
    }

    std::vector<std::string> submit(
        uint64_t frameIndex,
        const std::vector<RenderCommand>& commands,
        const SwapchainConfig& sc) override {
        std::vector<std::string> trace;
        trace.push_back(formatCalls(commands, "[Vulkan] vkBeginCommandBuffer", sc));
        trace.push_back("vkAcquireNextImageKHR(device, swapchain, UINT64_MAX, imgAvailSem, VK_NULL_HANDLE, &imageIndex);");

        for (const auto& cmd : commands) {
            std::visit(Overloaded{
                [&](const CmdCreateBuffer& c) {
                    trace.push_back("vkCreateBuffer(device, size=" + std::to_string(c.sizeBytes) + ", &buf_" + c.id + ");");
                },
                [&](const CmdBeginRenderPass& c) {
                    trace.push_back("vkCmdBeginRenderPass(cmdBuf, \"" + c.label + "\", VK_SUBPASS_CONTENTS_INLINE);");
                },
                [&](const CmdSetViewport& c) {
                    trace.push_back("vkCmdSetViewport(cmdBuf, 0, 1, " + std::to_string(int(c.viewport.width)) + "x" + std::to_string(int(c.viewport.height)) + ");");
                },
                [&](const CmdSetScissorRect& c) {
                    trace.push_back("vkCmdSetScissor(cmdBuf, 0, 1, " + std::to_string(c.scissor.width) + "x" + std::to_string(c.scissor.height) + ");");
                },
                [&](const CmdBindPipeline& c) {
                    trace.push_back("vkCmdBindPipeline(cmdBuf, VK_PIPELINE_BIND_POINT_GRAPHICS, pipe_" + c.id + ");");
                },
                [&](const CmdSetUniform& c) {
                    trace.push_back("vkCmdPushConstants(cmdBuf, layout, VK_SHADER_STAGE_ALL_GRAPHICS, 0, " + std::to_string(c.values.size() * 4) + ", u_" + c.name + ");");
                },
                [&](const CmdDraw& c) {
                    trace.push_back("vkCmdDraw(cmdBuf, " + std::to_string(c.vertexCount) + ", " + std::to_string(c.instanceCount) + ", " + std::to_string(c.firstVertex) + ", " + std::to_string(c.firstInstance) + ");");
                },
                [&](const CmdEndRenderPass&) {
                    trace.push_back("vkCmdEndRenderPass(cmdBuf);");
                },
                [&](const CmdPresent& c) {
                    trace.push_back("vkQueueSubmit(gfxQueue, 1, &submitInfo, fence_" + std::to_string(frameIndex) + "); vkQueuePresentKHR(presentQueue, \"" + c.swapchainLabel + "\");");
                }}, cmd);
        }
        return trace;
    }

    std::string compileShader(const std::string&, const std::string& label) const override {
        return "; SPIR-V module for " + label + "\nOpCapability Shader\nOpMemoryModel Logical Vulkan\n";
    }

    void dispose() override {}

private:
    HostPlatform platform_{HostPlatform::Linux};
};

// ---------------------------------------------------------------------------
// DirectX 12 Ultimate Backend (Windows)
// ---------------------------------------------------------------------------
class DirectX12Backend final : public IGraphicsBackend {
public:
    NativeBackendType type() const noexcept override { return NativeBackendType::DirectX12; }

    AdapterInfo initialize(HostPlatform, const SwapchainConfig&) override {
        return AdapterInfo{
            HostPlatform::Windows,
            NativeBackendType::DirectX12,
            "DirectX 12 Ultimate (FL 12_2)",
            "Symphony D3D12 Device (DXGI 1.6)",
            "HLSL SM 6.6",
            "IDXGISwapChain4",
            16384,
            true,
            true,
            true};
    }

    std::vector<std::string> submit(
        uint64_t frameIndex,
        const std::vector<RenderCommand>& commands,
        const SwapchainConfig& sc) override {
        std::vector<std::string> trace;
        trace.push_back(formatCalls(commands, "[D3D12] cmdList->Reset", sc));
        trace.push_back("UINT bbIdx = swapChain->GetCurrentBackBufferIndex();");
        trace.push_back("cmdList->ResourceBarrier(PRESENT -> RENDER_TARGET);");

        for (const auto& cmd : commands) {
            std::visit(Overloaded{
                [&](const CmdCreateBuffer& c) {
                    trace.push_back("device->CreateCommittedResource(size=" + std::to_string(c.sizeBytes) + ", &res_" + c.id + ");");
                },
                [&](const CmdBeginRenderPass&) {
                    trace.push_back("cmdList->OMSetRenderTargets(1, &rtvHandle, FALSE, &dsvHandle);");
                },
                [&](const CmdSetViewport& c) {
                    trace.push_back("cmdList->RSSetViewports(1, " + std::to_string(int(c.viewport.width)) + "x" + std::to_string(int(c.viewport.height)) + ");");
                },
                [&](const CmdSetScissorRect& c) {
                    trace.push_back("cmdList->RSSetScissorRects(1, " + std::to_string(c.scissor.width) + "x" + std::to_string(c.scissor.height) + ");");
                },
                [&](const CmdBindPipeline& c) {
                    trace.push_back("cmdList->SetPipelineState(pso_" + c.id + ".Get());");
                },
                [&](const CmdSetUniform& c) {
                    trace.push_back("cmdList->SetGraphicsRoot32BitConstants(" + std::to_string(c.binding) + ", " + std::to_string(c.values.size()) + ", u_" + c.name + ", 0);");
                },
                [&](const CmdDraw& c) {
                    trace.push_back("cmdList->DrawInstanced(" + std::to_string(c.vertexCount) + ", " + std::to_string(c.instanceCount) + ", 0, 0);");
                },
                [&](const CmdEndRenderPass&) {
                    trace.push_back("cmdList->ResourceBarrier(RENDER_TARGET -> PRESENT);");
                },
                [&](const CmdPresent&) {
                    trace.push_back("cmdList->Close(); cmdQueue->ExecuteCommandLists(1, lists); swapChain->Present(1, 0); // frame " + std::to_string(frameIndex));
                }}, cmd);
        }
        return trace;
    }

    std::string compileShader(const std::string&, const std::string& label) const override {
        return "// HLSL SM 6.6 lowered shader for " + label + "\nfloat4 fs_main() : SV_Target0 { return float4(0.06, 0.45, 0.36, 1.0); }\n";
    }

    void dispose() override {}
};

// ---------------------------------------------------------------------------
// Metal 3 Backend (macOS)
// ---------------------------------------------------------------------------
class MetalBackend final : public IGraphicsBackend {
public:
    NativeBackendType type() const noexcept override { return NativeBackendType::Metal; }

    AdapterInfo initialize(HostPlatform, const SwapchainConfig&) override {
        return AdapterInfo{
            HostPlatform::MacOS,
            NativeBackendType::Metal,
            "Metal 3.2 (Apple Silicon)",
            "Symphony Metal Device (CAMetalLayer)",
            "MSL 3.2",
            "CAMetalLayer",
            16384,
            true,
            true,
            true};
    }

    std::vector<std::string> submit(
        uint64_t frameIndex,
        const std::vector<RenderCommand>& commands,
        const SwapchainConfig& sc) override {
        std::vector<std::string> trace;
        trace.push_back(formatCalls(commands, "[Metal] commandQueue commandBuffer", sc));
        trace.push_back("id<CAMetalDrawable> drawable = [metalLayer nextDrawable];");

        for (const auto& cmd : commands) {
            std::visit(Overloaded{
                [&](const CmdCreateBuffer& c) {
                    trace.push_back("[device newBufferWithLength:" + std::to_string(c.sizeBytes) + " options:MTLResourceStorageModeShared];");
                },
                [&](const CmdBeginRenderPass&) {
                    trace.push_back("enc = [cmdBuf renderCommandEncoderWithDescriptor:passDesc];");
                },
                [&](const CmdSetViewport& c) {
                    trace.push_back("[enc setViewport:" + std::to_string(int(c.viewport.width)) + "x" + std::to_string(int(c.viewport.height)) + "];");
                },
                [&](const CmdSetScissorRect& c) {
                    trace.push_back("[enc setScissorRect:" + std::to_string(c.scissor.width) + "x" + std::to_string(c.scissor.height) + "];");
                },
                [&](const CmdBindPipeline& c) {
                    trace.push_back("[enc setRenderPipelineState:pso_" + c.id + "];");
                },
                [&](const CmdSetUniform& c) {
                    trace.push_back("[enc setFragmentBytes:u_" + c.name + " length:" + std::to_string(c.values.size() * 4) + " atIndex:" + std::to_string(c.binding) + "];");
                },
                [&](const CmdDraw& c) {
                    trace.push_back("[enc drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:" + std::to_string(c.vertexCount) + " instanceCount:" + std::to_string(c.instanceCount) + "];");
                },
                [&](const CmdEndRenderPass&) {
                    trace.push_back("[enc endEncoding];");
                },
                [&](const CmdPresent&) {
                    trace.push_back("[cmdBuf presentDrawable:drawable]; [cmdBuf commit]; // frame " + std::to_string(frameIndex));
                }}, cmd);
        }
        return trace;
    }

    std::string compileShader(const std::string&, const std::string& label) const override {
        return "// MSL 3.2 shader for " + label + "\n#include <metal_stdlib>\nusing namespace metal;\n";
    }

    void dispose() override {}
};

// ---------------------------------------------------------------------------
// OpenGL 4.6 Core Backend (Cross-Platform)
// ---------------------------------------------------------------------------
class OpenGLBackend final : public IGraphicsBackend {
public:
    NativeBackendType type() const noexcept override { return NativeBackendType::OpenGL; }

    AdapterInfo initialize(HostPlatform platform, const SwapchainConfig&) override {
        return AdapterInfo{
            platform,
            NativeBackendType::OpenGL,
            platform == HostPlatform::MacOS ? "OpenGL 4.1 Core" : "OpenGL 4.6 Core",
            "Symphony OpenGL Core Renderer",
            "GLSL 460 Core",
            platform == HostPlatform::Windows ? "wglSwapBuffers" : (platform == HostPlatform::MacOS ? "CGLFlushDrawable" : "eglSwapBuffers"),
            16384,
            false,
            false,
            platform != HostPlatform::MacOS};
    }

    std::vector<std::string> submit(
        uint64_t,
        const std::vector<RenderCommand>& commands,
        const SwapchainConfig& sc) override {
        std::vector<std::string> trace;
        trace.push_back(formatCalls(commands, "[OpenGL] MakeCurrent", sc));
        trace.push_back("glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);");
        trace.push_back("glUseProgram(prog_symphony);");
        trace.push_back("glDrawArraysInstanced(GL_TRIANGLES, 0, 384, 1);");
        trace.push_back("eglSwapBuffers(display, surface);");
        return trace;
    }

    std::string compileShader(const std::string&, const std::string& label) const override {
        return "#version 460 core\n// GLSL for " + label + "\n";
    }

    void dispose() override {}
};

// ---------------------------------------------------------------------------
// OpenCL 3.0 Compute Backend (Cross-Platform)
// ---------------------------------------------------------------------------
class OpenCLBackend final : public IGraphicsBackend {
public:
    NativeBackendType type() const noexcept override { return NativeBackendType::OpenCL; }

    AdapterInfo initialize(HostPlatform platform, const SwapchainConfig&) override {
        return AdapterInfo{
            platform,
            NativeBackendType::OpenCL,
            platform == HostPlatform::MacOS ? "OpenCL 1.2" : "OpenCL 3.0 ICD",
            "Symphony OpenCL Compute Rasterizer",
            "OpenCL C Kernel",
            "cl_mem image2d_t Interop",
            16384,
            false,
            false,
            true};
    }

    std::vector<std::string> submit(
        uint64_t,
        const std::vector<RenderCommand>& commands,
        const SwapchainConfig& sc) override {
        std::vector<std::string> trace;
        trace.push_back(formatCalls(commands, "[OpenCL] clCreateCommandQueueWithProperties", sc));
        trace.push_back("clEnqueueNDRangeKernel(queue, kernel, 2, nullptr, globalWorkSize, localWorkSize, 0, nullptr, &evt);");
        trace.push_back("clEnqueueReadImage(queue, outImage, CL_TRUE, origin, region, 0, 0, hostBuf, 0, nullptr, nullptr);");
        trace.push_back("clFinish(queue);");
        return trace;
    }

    std::string compileShader(const std::string&, const std::string& label) const override {
        return "// OpenCL C kernel for " + label + "\n__kernel void symphony_fs_main(__write_only image2d_t out) {}\n";
    }

    void dispose() override {}
};

// ---------------------------------------------------------------------------
// AMD Orochi Backend (Dynamic HIP / CUDA Runtime Loader)
// ---------------------------------------------------------------------------
class OrochiBackend final : public IGraphicsBackend {
public:
    NativeBackendType type() const noexcept override { return NativeBackendType::Orochi; }

    AdapterInfo initialize(HostPlatform platform, const SwapchainConfig&) override {
        platform_ = (platform == HostPlatform::MacOS) ? HostPlatform::Linux : platform;
        return AdapterInfo{
            platform_,
            NativeBackendType::Orochi,
            "AMD Orochi 2.0 (HIP + CUDA)",
            platform_ == HostPlatform::Windows
                ? "amdhip64.dll / nvcuda.dll (dynamic)"
                : "libamdhip64.so / libcuda.so (dynamic)",
            "HIP / CUDA (Orochi)",
            "oroDeviceptr Framebuffer",
            16384,
            true,
            false,
            true};
    }

    std::vector<std::string> submit(
        uint64_t,
        const std::vector<RenderCommand>&,
        const SwapchainConfig& sc) override {
        const uint32_t bx = (sc.width + 15) / 16;
        const uint32_t by = (sc.height + 15) / 16;
        return {
            "oroInitialize((oroApi)(ORO_API_HIP | ORO_API_CUDA), 0);",
            "oroDeviceGet(&oroDev, 0); oroCtxCreate(&oroCtx, 0, oroDev);",
            "oroModuleLoadData(&mod, ptxOrHsacoBlob); oroModuleGetFunction(&fn, mod, \"symphony_orochi_kernel\");",
            "oroModuleLaunchKernel(fn, " + std::to_string(bx) + ", " + std::to_string(by) + ", 1, 16, 16, 1, 0, stream, args, nullptr);",
            "oroStreamSynchronize(stream);"
        };
    }

    std::string compileShader(const std::string&, const std::string& label) const override {
        return "// Orochi HIP/CUDA kernel for " + label + "\nextern \"C\" __global__ void symphony_orochi_kernel() {}\n";
    }

    void dispose() override {}

private:
    HostPlatform platform_{HostPlatform::Linux};
};

// ---------------------------------------------------------------------------
// NVIDIA RTX Kit Backend (Mega Geometry, RTXDI, RTXGI, RTXNS, NRD)
// ---------------------------------------------------------------------------
class RtxKitBackend final : public IGraphicsBackend {
public:
    NativeBackendType type() const noexcept override { return NativeBackendType::RtxKit; }

    AdapterInfo initialize(HostPlatform platform, const SwapchainConfig&) override {
        platform_ = (platform == HostPlatform::MacOS) ? HostPlatform::Linux : platform;
        return AdapterInfo{
            platform_,
            NativeBackendType::RtxKit,
            "NVIDIA RTX Kit (RTXDI / RTXGI / NRD)",
            "Symphony RTX Kit Pipeline",
            "Slang (RTX Neural)",
            "NRD REBLUR Output",
            16384,
            true,
            true,
            true};
    }

    std::vector<std::string> submit(
        uint64_t frameIndex,
        const std::vector<RenderCommand>&,
        const SwapchainConfig& sc) override {
        return {
            "rtxkit::CreateContext(&rtxCtx, { enableMegaGeometry: true, enableNTC: true });",
            "rtxgi::UpdateProbes(rtxCtx, " + std::to_string(frameIndex) + ");",
            "rtxdi::BeginLightFrame(rtxCtx);",
            "rtxns::BindNeuralMaterialPipeline(rtxCtx, slangMod, \"symphony_rtx_raygen\");",
            "rtxCtx->DispatchRays(" + std::to_string(sc.width) + ", " + std::to_string(sc.height) + ", 1);",
            "nrd::Denoise(rtxCtx, NRD_METHOD_REBLUR_DIFFUSE_SPECULAR, gRadianceOut, gDenoisedOut);"
        };
    }

    std::string compileShader(const std::string&, const std::string& label) const override {
        return "// Slang RTX Neural shader for " + label + "\nimport rtxdi; import rtxgi; import rtxns_coopvec;\n";
    }

    void dispose() override {}

private:
    HostPlatform platform_{HostPlatform::Windows};
};

}  // namespace

HostPlatform detectHostPlatform() noexcept {
#if defined(_WIN32)
    return HostPlatform::Windows;
#elif defined(__APPLE__)
    return HostPlatform::MacOS;
#else
    return HostPlatform::Linux;
#endif
}

NativeBackendType resolveDefaultBackend(HostPlatform platform) noexcept {
    return (platform == HostPlatform::MacOS) ? NativeBackendType::Metal : NativeBackendType::Vulkan;
}

std::vector<NativeBackendType> getSupportedBackends(HostPlatform platform) {
    switch (platform) {
        case HostPlatform::Windows:
            return {NativeBackendType::Vulkan, NativeBackendType::DirectX12,
                    NativeBackendType::OpenGL, NativeBackendType::OpenCL,
                    NativeBackendType::Orochi, NativeBackendType::RtxKit};
        case HostPlatform::Linux:
            return {NativeBackendType::Vulkan, NativeBackendType::OpenGL,
                    NativeBackendType::OpenCL, NativeBackendType::Orochi,
                    NativeBackendType::RtxKit};
        case HostPlatform::MacOS:
            return {NativeBackendType::Metal, NativeBackendType::OpenGL,
                    NativeBackendType::OpenCL};
    }
    return {NativeBackendType::Vulkan};
}

const char* backendName(NativeBackendType backend) noexcept {
    switch (backend) {
        case NativeBackendType::Vulkan: return "Vulkan 1.3";
        case NativeBackendType::Metal: return "Metal 3";
        case NativeBackendType::DirectX12: return "DirectX 12";
        case NativeBackendType::OpenGL: return "OpenGL 4.6";
        case NativeBackendType::OpenCL: return "OpenCL 3.0";
        case NativeBackendType::Orochi: return "AMD Orochi";
        case NativeBackendType::RtxKit: return "NVIDIA RTX Kit";
    }
    return "Unknown";
}

std::unique_ptr<IGraphicsBackend> SymphonyGraphicsRouter::createBackend(NativeBackendType type) const {
    switch (type) {
        case NativeBackendType::Vulkan: return std::make_unique<VulkanBackend>();
        case NativeBackendType::DirectX12: return std::make_unique<DirectX12Backend>();
        case NativeBackendType::Metal: return std::make_unique<MetalBackend>();
        case NativeBackendType::OpenGL: return std::make_unique<OpenGLBackend>();
        case NativeBackendType::OpenCL: return std::make_unique<OpenCLBackend>();
        case NativeBackendType::Orochi: return std::make_unique<OrochiBackend>();
        case NativeBackendType::RtxKit: return std::make_unique<RtxKitBackend>();
    }
    return std::make_unique<VulkanBackend>();
}

SymphonyGraphicsRouter::SymphonyGraphicsRouter(HostPlatform platform, SwapchainConfig swapchain)
    : platform_(platform),
      backendType_(resolveDefaultBackend(platform)),
      swapchain_(swapchain),
      activeBackend_(createBackend(backendType_)) {
    adapterInfo_ = activeBackend_->initialize(platform_, swapchain_);
}

AdapterInfo SymphonyGraphicsRouter::setPlatform(HostPlatform platform) {
    platform_ = platform;
    auto supported = getSupportedBackends(platform);
    bool stillSupported = false;
    for (auto b : supported) {
        if (b == backendType_) {
            stillSupported = true;
            break;
        }
    }
    if (!stillSupported) {
        backendType_ = resolveDefaultBackend(platform);
        activeBackend_->dispose();
        activeBackend_ = createBackend(backendType_);
    }
    adapterInfo_ = activeBackend_->initialize(platform_, swapchain_);
    return adapterInfo_;
}

AdapterInfo SymphonyGraphicsRouter::setBackend(NativeBackendType backend) {
    auto supported = getSupportedBackends(platform_);
    for (auto b : supported) {
        if (b == backend) {
            activeBackend_->dispose();
            backendType_ = backend;
            activeBackend_ = createBackend(backend);
            adapterInfo_ = activeBackend_->initialize(platform_, swapchain_);
            return adapterInfo_;
        }
    }
    throw std::invalid_argument("Requested backend is not supported on current platform.");
}

WebGpuContextState SymphonyGraphicsRouter::initializeWebGpu(bool preferHighPerformance) {
    WebGpuContextState state{};
    state.initialized = true;
    state.platform = platform_;
    state.bridgedBackend = backendType_;
    state.preferredFormat = (backendType_ == NativeBackendType::Metal ||
                             backendType_ == NativeBackendType::DirectX12)
                                ? "bgra8unorm"
                                : "rgba8unorm";
    state.adapterDescription =
        std::string("Symphony WebGPU (") +
        (preferHighPerformance ? "high-performance" : "low-power") +
        ") -> " + backendName(backendType_);
    state.log.push_back("[WebGPU] Requested adapter via Dawn/wgpu bridge.");
    state.log.push_back("[GAL] Bound backend: " + std::string(backendName(backendType_)));
    return state;
}

std::vector<std::string> SymphonyGraphicsRouter::submitFrame(const std::vector<RenderCommand>& commands) {
    return activeBackend_->submit(++frameCounter_, commands, swapchain_);
}

// ---------------------------------------------------------------------------
// C ABI Exports for C# (.NET 8 P/Invoke)
// ---------------------------------------------------------------------------
extern "C" {

void* symphony_gal_create(uint32_t platform, uint32_t backend) {
    auto* router = new SymphonyGraphicsRouter(static_cast<HostPlatform>(platform));
    try {
        router->setBackend(static_cast<NativeBackendType>(backend));
    } catch (...) {
        // Keep platform default if requested backend is unavailable
    }
    return router;
}

void symphony_gal_destroy(void* handle) {
    delete static_cast<SymphonyGraphicsRouter*>(handle);
}

int32_t symphony_gal_set_backend(void* handle, uint32_t backend) {
    if (!handle) return -1;
    try {
        static_cast<SymphonyGraphicsRouter*>(handle)->setBackend(static_cast<NativeBackendType>(backend));
        return 0;
    } catch (...) {
        return -2;
    }
}

int32_t symphony_gal_init_webgpu(void* handle, int32_t highPerformance) {
    if (!handle) return -1;
    auto state = static_cast<SymphonyGraphicsRouter*>(handle)->initializeWebGpu(highPerformance != 0);
    return state.initialized ? 0 : -1;
}

uint32_t symphony_gal_submit_sample_frame(void* handle, uint32_t triangles, int32_t wireframe) {
    if (!handle) return 0;
    auto* router = static_cast<SymphonyGraphicsRouter*>(handle);
    std::vector<RenderCommand> cmds{
        CmdCreateBuffer{"vbo_symphony_scene", uint64_t(triangles) * 96, true},
        CmdBeginRenderPass{"SymphonyPrimaryPass", RgbaColor{}, true},
        CmdSetViewport{ViewportRect{0, 0, float(router->swapchain().width), float(router->swapchain().height), 0, 1}},
        CmdBindPipeline{"symphony_pbr_pso", wireframe != 0, ""},
        CmdDraw{triangles * 3, 1, 0, 0},
        CmdEndRenderPass{},
        CmdPresent{router->adapterInfo().swapchainType},
    };
    auto trace = router->submitFrame(cmds);
    return static_cast<uint32_t>(trace.size());
}

}  // extern "C"

}  // namespace symphony::gal
