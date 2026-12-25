// Symphony Web Kit — Native Graphics Abstraction Layer (C# 12 / .NET 8)
// Provides strongly-typed GAL abstractions matching the C++20 engine plus
// optional P/Invoke interop with libsymphony_gal / symphony_gal.dll.

using System.Runtime.InteropServices;

namespace Symphony.WebKit.Gal;

public enum HostPlatform : uint
{
    Windows = 0,
    Linux = 1,
    MacOS = 2,
}

public enum NativeBackendType : uint
{
    Vulkan = 0,
    Metal = 1,
    DirectX12 = 2,
    OpenGL = 3,
    OpenCL = 4,
    Orochi = 5,
    RtxKit = 6,
}

public sealed record SwapchainConfig(
    uint Width = 1280,
    uint Height = 720,
    string Format = "bgra8unorm",
    string PresentMode = "fifo",
    uint FrameCount = 3);

public sealed record AdapterInfo(
    HostPlatform Platform,
    NativeBackendType Backend,
    string ApiVersion,
    string DeviceName,
    string ShaderTarget,
    string SwapchainType,
    bool SupportsRayTracing,
    bool SupportsMeshShaders,
    bool SupportsAsyncCompute);

public sealed record WebGpuContextState(
    bool Initialized,
    HostPlatform Platform,
    NativeBackendType BridgedBackend,
    string PreferredFormat,
    string AdapterDescription,
    IReadOnlyList<string> Log);

public interface IRenderCommand { }
public sealed record CreateBufferCommand(string Id, ulong SizeBytes) : IRenderCommand;
public sealed record BeginRenderPassCommand(string Label, float R, float G, float B, float A) : IRenderCommand;
public sealed record SetViewportCommand(float Width, float Height) : IRenderCommand;
public sealed record BindPipelineCommand(string Id, bool Wireframe) : IRenderCommand;
public sealed record DrawCommand(uint VertexCount, uint InstanceCount = 1) : IRenderCommand;
public sealed record EndRenderPassCommand : IRenderCommand;
public sealed record PresentCommand(string SwapchainLabel) : IRenderCommand;

public interface IGraphicsBackend : IDisposable
{
    NativeBackendType Type { get; }
    AdapterInfo Initialize(HostPlatform platform, SwapchainConfig swapchain);
    IReadOnlyList<string> Submit(ulong frameIndex, IReadOnlyList<IRenderCommand> commands, SwapchainConfig swapchain);
}

public static class PlatformResolver
{
    public static HostPlatform DetectHostPlatform()
    {
        if (RuntimeInformation.IsOSPlatform(OSPlatform.Windows)) return HostPlatform.Windows;
        if (RuntimeInformation.IsOSPlatform(OSPlatform.OSX)) return HostPlatform.MacOS;
        return HostPlatform.Linux;
    }

    public static NativeBackendType ResolveDefaultBackend(HostPlatform platform) =>
        platform == HostPlatform.MacOS ? NativeBackendType.Metal : NativeBackendType.Vulkan;

    public static IReadOnlyList<NativeBackendType> GetSupportedBackends(HostPlatform platform) => platform switch
    {
        HostPlatform.Windows =>
        [
            NativeBackendType.Vulkan,
            NativeBackendType.DirectX12,
            NativeBackendType.OpenGL,
            NativeBackendType.OpenCL,
            NativeBackendType.Orochi,
            NativeBackendType.RtxKit,
        ],
        HostPlatform.Linux =>
        [
            NativeBackendType.Vulkan,
            NativeBackendType.OpenGL,
            NativeBackendType.OpenCL,
            NativeBackendType.Orochi,
            NativeBackendType.RtxKit,
        ],
        HostPlatform.MacOS =>
        [
            NativeBackendType.Metal,
            NativeBackendType.OpenGL,
            NativeBackendType.OpenCL,
        ],
        _ => [NativeBackendType.Vulkan],
    };
}

internal sealed class ManagedBackend(NativeBackendType type) : IGraphicsBackend
{
    public NativeBackendType Type => type;

    public AdapterInfo Initialize(HostPlatform platform, SwapchainConfig swapchain) => type switch
    {
        NativeBackendType.Vulkan => new(platform, type, "Vulkan 1.3.296", "Symphony Vulkan ICD", "SPIR-V IR", "VkSwapchainKHR", true, true, true),
        NativeBackendType.DirectX12 => new(HostPlatform.Windows, type, "DirectX 12 Ultimate (FL 12_2)", "Symphony D3D12 Device", "HLSL SM 6.6", "IDXGISwapChain4", true, true, true),
        NativeBackendType.Metal => new(HostPlatform.MacOS, type, "Metal 3.2 (Apple Silicon)", "Symphony Metal Device", "MSL 3.2", "CAMetalLayer", true, true, true),
        NativeBackendType.OpenGL => new(platform, type, "OpenGL 4.6 Core", "Symphony OpenGL Renderer", "GLSL 460 Core", "GLFramebuffer", false, false, true),
        NativeBackendType.OpenCL => new(platform, type, "OpenCL 3.0 ICD", "Symphony OpenCL Compute", "OpenCL C Kernel", "cl_mem image2d_t", false, false, true),
        NativeBackendType.Orochi => new(platform, type, "AMD Orochi 2.0 (HIP + CUDA)", "Dynamic amdhip64/nvcuda Loader", "HIP / CUDA (Orochi)", "oroDeviceptr", true, false, true),
        NativeBackendType.RtxKit => new(platform, type, "NVIDIA RTX Kit (RTXDI/RTXGI/NRD)", "Symphony RTX Kit Pipeline", "Slang (RTX Neural)", "NRD REBLUR Output", true, true, true),
        _ => throw new ArgumentOutOfRangeException(nameof(type)),
    };

    public IReadOnlyList<string> Submit(ulong frameIndex, IReadOnlyList<IRenderCommand> commands, SwapchainConfig sc)
    {
        var trace = new List<string>(commands.Count + 2)
        {
            $"[{type}] Begin frame #{frameIndex} ({sc.Width}x{sc.Height}, {sc.Format})"
        };

        foreach (var cmd in commands)
        {
            trace.Add((type, cmd) switch
            {
                (NativeBackendType.Vulkan, DrawCommand d) => $"vkCmdDraw(cmdBuf, {d.VertexCount}, {d.InstanceCount}, 0, 0);",
                (NativeBackendType.DirectX12, DrawCommand d) => $"cmdList->DrawInstanced({d.VertexCount}, {d.InstanceCount}, 0, 0);",
                (NativeBackendType.Metal, DrawCommand d) => $"[enc drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:{d.VertexCount}];",
                (NativeBackendType.OpenGL, DrawCommand d) => $"glDrawArraysInstanced(GL_TRIANGLES, 0, {d.VertexCount}, {d.InstanceCount});",
                (NativeBackendType.OpenCL, DrawCommand) => $"clEnqueueNDRangeKernel(queue, kernel, 2, nullptr, globalSize, localSize);",
                (NativeBackendType.Orochi, DrawCommand) => $"oroModuleLaunchKernel(fn, {(sc.Width + 15) / 16}, {(sc.Height + 15) / 16}, 1, 16, 16, 1, 0, stream, args, nullptr);",
                (NativeBackendType.RtxKit, DrawCommand) => $"rtxCtx->DispatchRays({sc.Width}, {sc.Height}, 1); nrd::Denoise(REBLUR);",
                (_, CreateBufferCommand b) => $"CreateBuffer(\"{b.Id}\", {b.SizeBytes} bytes)",
                (_, BeginRenderPassCommand p) => $"BeginRenderPass(\"{p.Label}\", clear=({p.R:F2}, {p.G:F2}, {p.B:F2}, {p.A:F2}))",
                (_, SetViewportCommand v) => $"SetViewport({v.Width}x{v.Height})",
                (_, BindPipelineCommand p) => $"BindPipeline(\"{p.Id}\", wireframe={p.Wireframe})",
                (_, EndRenderPassCommand) => "EndRenderPass()",
                (_, PresentCommand p) => $"Present(\"{p.SwapchainLabel}\")",
                _ => cmd.ToString() ?? string.Empty,
            });
        }

        return trace;
    }

    public void Dispose() { }
}

/// <summary>
/// Direct P/Invoke bridge to the native C++20 symphony_gal shared library.
/// </summary>
public static partial class NativeGalInterop
{
    private const string LibName = "symphony_gal";

    [LibraryImport(LibName, EntryPoint = "symphony_gal_create")]
    public static partial nint Create(uint platform, uint backend);

    [LibraryImport(LibName, EntryPoint = "symphony_gal_destroy")]
    public static partial void Destroy(nint handle);

    [LibraryImport(LibName, EntryPoint = "symphony_gal_set_backend")]
    public static partial int SetBackend(nint handle, uint backend);

    [LibraryImport(LibName, EntryPoint = "symphony_gal_init_webgpu")]
    public static partial int InitWebGpu(nint handle, int highPerformance);

    [LibraryImport(LibName, EntryPoint = "symphony_gal_submit_sample_frame")]
    public static partial uint SubmitSampleFrame(nint handle, uint triangles, int wireframe);
}

public sealed class SymphonyGraphicsRouter : IDisposable
{
    private IGraphicsBackend _activeBackend;
    private ulong _frameIndex;

    public HostPlatform Platform { get; private set; }
    public NativeBackendType BackendType { get; private set; }
    public SwapchainConfig Swapchain { get; private set; }
    public AdapterInfo AdapterInfo { get; private set; }

    public SymphonyGraphicsRouter(HostPlatform? platform = null, SwapchainConfig? swapchain = null)
    {
        Platform = platform ?? PlatformResolver.DetectHostPlatform();
        Swapchain = swapchain ?? new SwapchainConfig();
        BackendType = PlatformResolver.ResolveDefaultBackend(Platform);
        _activeBackend = new ManagedBackend(BackendType);
        AdapterInfo = _activeBackend.Initialize(Platform, Swapchain);
    }

    public AdapterInfo SetBackend(NativeBackendType backend)
    {
        if (!PlatformResolver.GetSupportedBackends(Platform).Contains(backend))
            throw new PlatformNotSupportedException($"{backend} is not supported on {Platform}.");

        _activeBackend.Dispose();
        BackendType = backend;
        _activeBackend = new ManagedBackend(backend);
        AdapterInfo = _activeBackend.Initialize(Platform, Swapchain);
        return AdapterInfo;
    }

    public WebGpuContextState InitializeWebGpu(bool highPerformance = true)
    {
        var format = BackendType is NativeBackendType.Metal or NativeBackendType.DirectX12
            ? "bgra8unorm"
            : "rgba8unorm";

        return new WebGpuContextState(
            Initialized: true,
            Platform: Platform,
            BridgedBackend: BackendType,
            PreferredFormat: format,
            AdapterDescription: $"Symphony WebGPU ({(highPerformance ? "high-performance" : "low-power")}) -> {AdapterInfo.ApiVersion}",
            Log:
            [
                $"[WebGPU] Initializing adapter context on {Platform}...",
                $"[GAL] Routed through {AdapterInfo.ApiVersion} ({AdapterInfo.ShaderTarget}).",
            ]);
    }

    public IReadOnlyList<string> SubmitFrame(IReadOnlyList<IRenderCommand> commands) =>
        _activeBackend.Submit(++_frameIndex, commands, Swapchain);

    public void Dispose() => _activeBackend.Dispose();
}
