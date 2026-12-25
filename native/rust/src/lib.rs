//! Symphony Web Kit — Native Graphics Abstraction Layer (Rust 2021)
//! Routes platform-neutral rendering & compute commands across:
//!   Vulkan 1.3 · DirectX 12 · Metal 3 · OpenGL 4.6 · OpenCL 3.0
//!   AMD Orochi (HIP/CUDA) · NVIDIA RTX Kit · WebGPU

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HostPlatform {
    Windows,
    Linux,
    MacOS,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NativeBackendType {
    Vulkan,
    Metal,
    DirectX12,
    OpenGL,
    OpenCL,
    Orochi,
    RtxKit,
}

#[derive(Debug, Clone)]
pub struct SwapchainConfig {
    pub width: u32,
    pub height: u32,
    pub format: String,
    pub present_mode: String,
    pub frame_count: u32,
}

impl Default for SwapchainConfig {
    fn default() -> Self {
        Self {
            width: 1280,
            height: 720,
            format: "bgra8unorm".to_string(),
            present_mode: "fifo".to_string(),
            frame_count: 3,
        }
    }
}

#[derive(Debug, Clone)]
pub struct AdapterInfo {
    pub platform: HostPlatform,
    pub backend: NativeBackendType,
    pub api_version: &'static str,
    pub shader_target: &'static str,
    pub swapchain_type: &'static str,
    pub ray_tracing: bool,
    pub mesh_shaders: bool,
    pub async_compute: bool,
}

#[derive(Debug, Clone)]
pub enum RenderCommand {
    CreateBuffer { id: String, size_bytes: u64 },
    BeginRenderPass { label: String, clear_rgba: [f32; 4] },
    SetViewport { width: u32, height: u32 },
    BindPipeline { id: String, wireframe: bool },
    Draw { vertex_count: u32, instance_count: u32 },
    EndRenderPass,
    Present { swapchain_label: String },
}

#[derive(Debug, Clone)]
pub struct WebGpuContextState {
    pub initialized: bool,
    pub platform: HostPlatform,
    pub bridged_backend: NativeBackendType,
    pub preferred_format: String,
    pub adapter_description: String,
}

pub fn detect_host_platform() -> HostPlatform {
    if cfg!(target_os = "windows") {
        HostPlatform::Windows
    } else if cfg!(target_os = "macos") {
        HostPlatform::MacOS
    } else {
        HostPlatform::Linux
    }
}

pub fn supported_backends(platform: HostPlatform) -> &'static [NativeBackendType] {
    use NativeBackendType::*;
    match platform {
        HostPlatform::Windows => &[Vulkan, DirectX12, OpenGL, OpenCL, Orochi, RtxKit],
        HostPlatform::Linux => &[Vulkan, OpenGL, OpenCL, Orochi, RtxKit],
        HostPlatform::MacOS => &[Metal, OpenGL, OpenCL],
    }
}

pub fn default_backend(platform: HostPlatform) -> NativeBackendType {
    match platform {
        HostPlatform::MacOS => NativeBackendType::Metal,
        _ => NativeBackendType::Vulkan,
    }
}

pub trait GraphicsBackend {
    fn backend_type(&self) -> NativeBackendType;
    fn initialize(&mut self, platform: HostPlatform, swapchain: &SwapchainConfig) -> AdapterInfo;
    fn submit(
        &mut self,
        frame_index: u64,
        commands: &[RenderCommand],
        swapchain: &SwapchainConfig,
    ) -> Vec<String>;
}

struct BackendImpl {
    kind: NativeBackendType,
}

impl GraphicsBackend for BackendImpl {
    fn backend_type(&self) -> NativeBackendType {
        self.kind
    }

    fn initialize(&mut self, platform: HostPlatform, _sc: &SwapchainConfig) -> AdapterInfo {
        use NativeBackendType::*;
        match self.kind {
            Vulkan => AdapterInfo {
                platform,
                backend: Vulkan,
                api_version: "Vulkan 1.3.296",
                shader_target: "SPIR-V IR",
                swapchain_type: "VkSwapchainKHR",
                ray_tracing: true,
                mesh_shaders: true,
                async_compute: true,
            },
            DirectX12 => AdapterInfo {
                platform: HostPlatform::Windows,
                backend: DirectX12,
                api_version: "DirectX 12 Ultimate (FL 12_2)",
                shader_target: "HLSL SM 6.6",
                swapchain_type: "IDXGISwapChain4",
                ray_tracing: true,
                mesh_shaders: true,
                async_compute: true,
            },
            Metal => AdapterInfo {
                platform: HostPlatform::MacOS,
                backend: Metal,
                api_version: "Metal 3.2 (Apple Silicon)",
                shader_target: "MSL 3.2",
                swapchain_type: "CAMetalLayer",
                ray_tracing: true,
                mesh_shaders: true,
                async_compute: true,
            },
            OpenGL => AdapterInfo {
                platform,
                backend: OpenGL,
                api_version: "OpenGL 4.6 Core",
                shader_target: "GLSL 460 Core",
                swapchain_type: "GLFramebuffer",
                ray_tracing: false,
                mesh_shaders: false,
                async_compute: platform != HostPlatform::MacOS,
            },
            OpenCL => AdapterInfo {
                platform,
                backend: OpenCL,
                api_version: "OpenCL 3.0 ICD",
                shader_target: "OpenCL C Kernel",
                swapchain_type: "cl_mem image2d_t",
                ray_tracing: false,
                mesh_shaders: false,
                async_compute: true,
            },
            Orochi => AdapterInfo {
                platform,
                backend: Orochi,
                api_version: "AMD Orochi 2.0 (HIP + CUDA)",
                shader_target: "HIP / CUDA (Orochi)",
                swapchain_type: "oroDeviceptr",
                ray_tracing: true,
                mesh_shaders: false,
                async_compute: true,
            },
            RtxKit => AdapterInfo {
                platform,
                backend: RtxKit,
                api_version: "NVIDIA RTX Kit (RTXDI/RTXGI/NRD)",
                shader_target: "Slang (RTX Neural)",
                swapchain_type: "NRD REBLUR Output",
                ray_tracing: true,
                mesh_shaders: true,
                async_compute: true,
            },
        }
    }

    fn submit(
        &mut self,
        frame_index: u64,
        commands: &[RenderCommand],
        sc: &SwapchainConfig,
    ) -> Vec<String> {
        let mut out = vec![format!(
            "[{:?}] frame={} {}x{} ({})",
            self.kind, frame_index, sc.width, sc.height, sc.format
        )];
        for cmd in commands {
            let line = match (self.kind, cmd) {
                (NativeBackendType::Vulkan, RenderCommand::Draw { vertex_count, instance_count }) => {
                    format!("vkCmdDraw(cmdBuf, {vertex_count}, {instance_count}, 0, 0);")
                }
                (NativeBackendType::DirectX12, RenderCommand::Draw { vertex_count, instance_count }) => {
                    format!("cmdList->DrawInstanced({vertex_count}, {instance_count}, 0, 0);")
                }
                (NativeBackendType::Metal, RenderCommand::Draw { vertex_count, .. }) => {
                    format!("[enc drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:{vertex_count}];")
                }
                (NativeBackendType::Orochi, RenderCommand::Draw { .. }) => {
                    let gx = (sc.width + 15) / 16;
                    let gy = (sc.height + 15) / 16;
                    format!("oroModuleLaunchKernel(fn, {gx}, {gy}, 1, 16, 16, 1, 0, stream, args, nullptr);")
                }
                (NativeBackendType::RtxKit, RenderCommand::Draw { .. }) => {
                    format!("rtxCtx->DispatchRays({}, {}, 1); nrd::Denoise(REBLUR);", sc.width, sc.height)
                }
                (_, other) => format!("{other:?}"),
            };
            out.push(line);
        }
        out
    }
}

pub struct SymphonyGraphicsRouter {
    platform: HostPlatform,
    backend_type: NativeBackendType,
    swapchain: SwapchainConfig,
    adapter_info: AdapterInfo,
    active_backend: Box<dyn GraphicsBackend>,
    frame_counter: u64,
}

impl SymphonyGraphicsRouter {
    pub fn new(platform: HostPlatform, swapchain: SwapchainConfig) -> Self {
        let backend_type = default_backend(platform);
        let mut active_backend = Box::new(BackendImpl { kind: backend_type });
        let adapter_info = active_backend.initialize(platform, &swapchain);
        Self {
            platform,
            backend_type,
            swapchain,
            adapter_info,
            active_backend,
            frame_counter: 0,
        }
    }

    pub fn set_backend(&mut self, backend: NativeBackendType) -> Result<&AdapterInfo, &'static str> {
        if !supported_backends(self.platform).contains(&backend) {
            return Err("Requested backend is not supported on this platform");
        }
        self.backend_type = backend;
        self.active_backend = Box::new(BackendImpl { kind: backend });
        self.adapter_info = self.active_backend.initialize(self.platform, &self.swapchain);
        Ok(&self.adapter_info)
    }

    pub fn initialize_webgpu(&self, high_performance: bool) -> WebGpuContextState {
        let profile = if high_performance { "high-performance" } else { "low-power" };
        let preferred_format = match self.backend_type {
            NativeBackendType::Metal | NativeBackendType::DirectX12 => "bgra8unorm",
            _ => "rgba8unorm",
        };
        WebGpuContextState {
            initialized: true,
            platform: self.platform,
            bridged_backend: self.backend_type,
            preferred_format: preferred_format.to_string(),
            adapter_description: format!(
                "Symphony WebGPU ({profile}) -> {}",
                self.adapter_info.api_version
            ),
        }
    }

    pub fn submit_frame(&mut self, commands: &[RenderCommand]) -> Vec<String> {
        self.frame_counter += 1;
        self.active_backend
            .submit(self.frame_counter, commands, &self.swapchain)
    }
}
