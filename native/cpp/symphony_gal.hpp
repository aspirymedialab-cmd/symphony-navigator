#pragma once

/**
 * Symphony Web Kit — Native Graphics Abstraction Layer (C++20)
 * Offshoot lineage: Netscape/Mozilla Gecko Frame Pipeline -> Symphony GAL
 *
 * Routes platform-neutral rendering and compute commands through:
 *   - Vulkan 1.3 (Windows / Linux)
 *   - DirectX 12 Ultimate (Windows)
 *   - Metal 3 (macOS)
 *   - OpenGL 4.6 Core (Windows / Linux / macOS)
 *   - OpenCL 3.0 Compute (Windows / Linux / macOS)
 *   - AMD Orochi Dynamic HIP/CUDA (Windows / Linux)
 *   - NVIDIA RTX Kit (RTXDI / RTXGI / Mega Geometry / Neural Shaders / NRD)
 */

#include <cstdint>
#include <memory>
#include <string>
#include <variant>
#include <vector>

namespace symphony::gal {

enum class HostPlatform : uint32_t {
    Windows = 0,
    Linux = 1,
    MacOS = 2,
};

enum class NativeBackendType : uint32_t {
    Vulkan = 0,
    Metal = 1,
    DirectX12 = 2,
    OpenGL = 3,
    OpenCL = 4,
    Orochi = 5,
    RtxKit = 6,
};

enum class TextureFormat : uint32_t {
    Bgra8Unorm,
    Rgba8Unorm,
    Rgba16Float,
    Depth24PlusStencil8,
    Depth32Float,
};

enum class PresentMode : uint32_t {
    Fifo,
    Mailbox,
    Immediate,
};

struct RgbaColor {
    float r{0.04f}, g{0.09f}, b{0.16f}, a{1.0f};
};

struct ViewportRect {
    float x{0}, y{0}, width{1280}, height{720}, minDepth{0}, maxDepth{1};
};

struct ScissorRect {
    int32_t x{0}, y{0};
    uint32_t width{1280}, height{720};
};

struct SwapchainConfig {
    uint32_t width{1280};
    uint32_t height{720};
    TextureFormat format{TextureFormat::Bgra8Unorm};
    PresentMode presentMode{PresentMode::Fifo};
    uint32_t frameCount{3};
};

struct AdapterInfo {
    HostPlatform platform;
    NativeBackendType backend;
    std::string apiVersion;
    std::string deviceName;
    std::string shaderTarget;
    std::string swapchainType;
    uint32_t maxTextureDimension2D{16384};
    bool supportsRayTracing{false};
    bool supportsMeshShaders{false};
    bool supportsAsyncCompute{false};
};

struct CmdBeginRenderPass {
    std::string label;
    RgbaColor clearColor;
    bool clear{true};
};

struct CmdSetViewport {
    ViewportRect viewport;
};

struct CmdSetScissorRect {
    ScissorRect scissor;
};

struct CmdCreateBuffer {
    std::string id;
    uint64_t sizeBytes{0};
    bool hostVisible{true};
};

struct CmdBindPipeline {
    std::string id;
    bool wireframe{false};
    std::string wgslSource;
};

struct CmdSetUniform {
    uint32_t binding{0};
    std::string name;
    std::vector<float> values;
};

struct CmdDraw {
    uint32_t vertexCount{3};
    uint32_t instanceCount{1};
    uint32_t firstVertex{0};
    uint32_t firstInstance{0};
};

struct CmdEndRenderPass {};

struct CmdPresent {
    std::string swapchainLabel;
};

using RenderCommand = std::variant<
    CmdBeginRenderPass,
    CmdSetViewport,
    CmdSetScissorRect,
    CmdCreateBuffer,
    CmdBindPipeline,
    CmdSetUniform,
    CmdDraw,
    CmdEndRenderPass,
    CmdPresent>;

struct WebGpuContextState {
    bool initialized{false};
    bool nativeAdapter{false};
    HostPlatform platform{HostPlatform::Linux};
    NativeBackendType bridgedBackend{NativeBackendType::Vulkan};
    std::string preferredFormat{"bgra8unorm"};
    std::string adapterDescription;
    std::vector<std::string> log;
};

class IGraphicsBackend {
public:
    virtual ~IGraphicsBackend() = default;
    virtual NativeBackendType type() const noexcept = 0;
    virtual AdapterInfo initialize(HostPlatform platform, const SwapchainConfig& swapchain) = 0;
    virtual std::vector<std::string> submit(
        uint64_t frameIndex,
        const std::vector<RenderCommand>& commands,
        const SwapchainConfig& swapchain) = 0;
    virtual std::string compileShader(const std::string& wgslSource, const std::string& label) const = 0;
    virtual void dispose() = 0;
};

HostPlatform detectHostPlatform() noexcept;
NativeBackendType resolveDefaultBackend(HostPlatform platform) noexcept;
std::vector<NativeBackendType> getSupportedBackends(HostPlatform platform);
const char* backendName(NativeBackendType backend) noexcept;

class SymphonyGraphicsRouter {
public:
    explicit SymphonyGraphicsRouter(
        HostPlatform platform = detectHostPlatform(),
        SwapchainConfig swapchain = {});

    HostPlatform platform() const noexcept { return platform_; }
    NativeBackendType backendType() const noexcept { return backendType_; }
    const AdapterInfo& adapterInfo() const noexcept { return adapterInfo_; }
    const SwapchainConfig& swapchain() const noexcept { return swapchain_; }

    AdapterInfo setPlatform(HostPlatform platform);
    AdapterInfo setBackend(NativeBackendType backend);
    WebGpuContextState initializeWebGpu(bool preferHighPerformance = true);
    std::vector<std::string> submitFrame(const std::vector<RenderCommand>& commands);

private:
    std::unique_ptr<IGraphicsBackend> createBackend(NativeBackendType type) const;

    HostPlatform platform_;
    NativeBackendType backendType_;
    SwapchainConfig swapchain_;
    AdapterInfo adapterInfo_;
    std::unique_ptr<IGraphicsBackend> activeBackend_;
    uint64_t frameCounter_{0};
};

// Flat C ABI exported for C# (.NET P/Invoke) and other language bindings
extern "C" {
    void* symphony_gal_create(uint32_t platform, uint32_t backend);
    void  symphony_gal_destroy(void* handle);
    int32_t symphony_gal_set_backend(void* handle, uint32_t backend);
    int32_t symphony_gal_init_webgpu(void* handle, int32_t highPerformance);
    uint32_t symphony_gal_submit_sample_frame(void* handle, uint32_t triangles, int32_t wireframe);
}

}  // namespace symphony::gal
