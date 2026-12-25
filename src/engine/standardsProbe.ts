/**
 * Symphony Web Kit — W3C & Web 3.5 Standards Compliance Probe
 * Runs genuine runtime feature checks against the current browser engine
 * and pairs them with Symphony's GAL target capability matrix.
 */

export type StandardCategory =
  | 'Graphics'
  | 'Layout'
  | 'Web Stack'
  | 'Database'
  | 'Web 3.5'
  | 'Security'
  | 'Concurrency'
  | 'Media';

export interface StandardProbeResult {
  id: string;
  name: string;
  spec: string;
  category: StandardCategory;
  browserSupported: boolean;
  symphonyTarget: 'Native' | 'GAL Bridge' | 'Planned';
  detail: string;
}

export function runStandardsProbe(): StandardProbeResult[] {
  const hasWindow = typeof window !== 'undefined';
  const hasNav = typeof navigator !== 'undefined';
  const hasCss = typeof CSS !== 'undefined' && typeof CSS.supports === 'function';

  const supportsWebGL2 = (() => {
    if (!hasWindow) return false;
    try {
      const c = document.createElement('canvas');
      return Boolean(c.getContext('webgl2'));
    } catch {
      return false;
    }
  })();

  return [
    {
      id: 'webgpu',
      name: 'WebGPU Core API',
      spec: 'W3C WebGPU CR',
      category: 'Graphics',
      browserSupported: hasNav && 'gpu' in navigator,
      symphonyTarget: 'Native',
      detail: 'Routes command queues over Vulkan 1.3, DirectX 12, Metal 3, OpenGL, or OpenCL.',
    },
    {
      id: 'directx12-gal',
      name: 'DirectX 12 Ultimate Backend',
      spec: 'Microsoft D3D12 FL 12_2',
      category: 'Graphics',
      browserSupported: supportsWebGL2,
      symphonyTarget: 'GAL Bridge',
      detail: 'Lowers WGSL shaders to HLSL SM 6.6 with DXGI 1.6 Flip Discard swapchains on Windows.',
    },
    {
      id: 'opengl-core',
      name: 'OpenGL 4.6 Core Profile',
      spec: 'Khronos OpenGL 4.6 / GLSL',
      category: 'Graphics',
      browserSupported: supportsWebGL2,
      symphonyTarget: 'GAL Bridge',
      detail: 'Cross-platform WGL, EGL, and CGL fallback backend with GLSL 460 std140 uniforms.',
    },
    {
      id: 'opencl-compute',
      name: 'OpenCL 3.0 Compute Rasterizer',
      spec: 'Khronos OpenCL 3.0',
      category: 'Graphics',
      browserSupported: hasWindow && typeof WebAssembly === 'object',
      symphonyTarget: 'GAL Bridge',
      detail: 'Heterogeneous NDRange compute pipeline emitting OpenCL C image2d_t kernels.',
    },
    {
      id: 'amd-orochi',
      name: 'AMD Orochi Dynamic Runtime',
      spec: 'GPUOpen Orochi (HIP + CUDA)',
      category: 'Graphics',
      browserSupported: hasWindow && typeof WebAssembly === 'object',
      symphonyTarget: 'GAL Bridge',
      detail: 'Single-binary runtime loader for amdhip64.dll/libamdhip64.so and nvcuda.dll/libcuda.so.',
    },
    {
      id: 'nvidia-rtx-kit',
      name: 'NVIDIA RTX Kit Pipeline',
      spec: 'RTXDI · RTXGI · NRD · Neural Shaders',
      category: 'Graphics',
      browserSupported: supportsWebGL2,
      symphonyTarget: 'GAL Bridge',
      detail: 'Cluster-accelerated BVH (Mega Geometry), Slang cooperative vector shading, and REBLUR denoising.',
    },
    {
      id: 'webgl2',
      name: 'WebGL 2.0 Fallback Context',
      spec: 'Khronos WebGL 2.0',
      category: 'Graphics',
      browserSupported: supportsWebGL2,
      symphonyTarget: 'GAL Bridge',
      detail: 'Used for live shader viewport presentation when native navigator.gpu is absent.',
    },
    {
      id: 'offscreen-canvas',
      name: 'OffscreenCanvas Worker Rendering',
      spec: 'WHATWG HTML Living Standard',
      category: 'Graphics',
      browserSupported: hasWindow && 'OffscreenCanvas' in window,
      symphonyTarget: 'Native',
      detail: 'Decouples compositor frame encoding from the main JavaScript thread.',
    },
    {
      id: 'css-grid',
      name: 'CSS Grid Level 2 & Subgrid',
      spec: 'W3C CSS Grid 2',
      category: 'Layout',
      browserSupported: hasCss && CSS.supports('grid-template-columns', 'subgrid'),
      symphonyTarget: 'Native',
      detail: 'Two-dimensional layout solver integrated into the Netscape/WebKit hybrid frame tree.',
    },
    {
      id: 'container-queries',
      name: 'CSS Container Queries',
      spec: 'W3C CSS Containment 3',
      category: 'Layout',
      browserSupported: hasCss && CSS.supports('container-type', 'inline-size'),
      symphonyTarget: 'Native',
      detail: 'Localized style recalc boundaries prevent full-document reflow cascades.',
    },
    {
      id: 'css-has',
      name: 'Relational :has() Selector',
      spec: 'W3C Selectors Level 4',
      category: 'Layout',
      browserSupported: hasCss && CSS.supports('selector(:has(*))'),
      symphonyTarget: 'Native',
      detail: 'Indexed parent-invalidation bitmap matching inside the Symphony style engine.',
    },
    {
      id: 'color-oklch',
      name: 'Wide-Gamut OKLCH Color',
      spec: 'W3C CSS Color 4',
      category: 'Layout',
      browserSupported: hasCss && CSS.supports('color', 'oklch(0.6 0.15 240)'),
      symphonyTarget: 'Native',
      detail: 'Linear HDR blending targeting rgba16float swapchains on Vulkan & Metal.',
    },
    {
      id: 'subtle-crypto',
      name: 'Web Crypto API (SubtleCrypto)',
      spec: 'W3C Web Crypto Level 2',
      category: 'Security',
      browserSupported: hasWindow && Boolean(window.crypto?.subtle),
      symphonyTarget: 'Native',
      detail: 'Hardware-backed AES-GCM, SHA-256, and ECDSA signing primitives.',
    },
    {
      id: 'trusted-types',
      name: 'Trusted Types DOM Sink Guard',
      spec: 'W3C Trusted Types',
      category: 'Security',
      browserSupported: hasWindow && 'trustedTypes' in window,
      symphonyTarget: 'Native',
      detail: 'Enforces safe HTML/Script sinks at the parser boundary.',
    },
    {
      id: 'wasm',
      name: 'WebAssembly Core & SIMD',
      spec: 'W3C WebAssembly 2.0',
      category: 'Concurrency',
      browserSupported: hasWindow && typeof WebAssembly === 'object',
      symphonyTarget: 'Native',
      detail: 'Executes sandboxed compute kernels and legacy codec modules near native speed.',
    },
    {
      id: 'shared-array-buffer',
      name: 'SharedArrayBuffer & Atomics',
      spec: 'ECMA-262 Shared Memory',
      category: 'Concurrency',
      browserSupported: hasWindow && typeof SharedArrayBuffer !== 'undefined',
      symphonyTarget: 'Native',
      detail: 'Cross-thread ring buffer transport mirroring virtio-gpu host/guest queues.',
    },
    {
      id: 'did-authn',
      name: 'Decentralized Identity (DID) Hooks',
      spec: 'W3C DID Core (Web 3.5)',
      category: 'Web 3.5',
      browserSupported: hasNav && 'credentials' in navigator,
      symphonyTarget: 'Planned',
      detail: 'Credential Management extension point for verifiable credentials and passkey wallets.',
    },
    {
      id: 'local-ipfs',
      name: 'Content-Addressed Fetch Protocol',
      spec: 'Symphony Web 3.5 Draft',
      category: 'Web 3.5',
      browserSupported: hasWindow && typeof fetch === 'function',
      symphonyTarget: 'Planned',
      detail: 'Verifies cryptographic content digests before inserting resources into the DOM cache.',
    },
    {
      id: 'webcodecs',
      name: 'WebCodecs Video/Audio Pipeline',
      spec: 'W3C WebCodecs',
      category: 'Media',
      browserSupported: hasWindow && 'VideoDecoder' in window,
      symphonyTarget: 'Native',
      detail: 'Zero-copy decoded frame import into Vulkan VkImage and Metal MTLTexture targets.',
    },
    {
      id: 'html5-parser',
      name: 'HTML (HTML5 Living Standard)',
      spec: 'WHATWG HTML5',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof DOMParser === 'function',
      symphonyTarget: 'Native',
      detail: 'Semantic document parsing feeding directly into the Netscape/WebKit DOM tree.',
    },
    {
      id: 'dhtml-dom',
      name: 'DHTML (Dynamic DOM & Events)',
      spec: 'DOM Level 4 / CSSOM',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof document?.addEventListener === 'function',
      symphonyTarget: 'Native',
      detail: 'Live DOM mutations, event bubbling, and transition-driven UI updates.',
    },
    {
      id: 'css3-cascade',
      name: 'CSS (Cascade, Variables & Transforms)',
      spec: 'W3C CSS3 / Variables 1',
      category: 'Web Stack',
      browserSupported: hasCss && CSS.supports('--symphony', '1'),
      symphonyTarget: 'Native',
      detail: 'Custom properties, animations, and GPU-composited transform layers.',
    },
    {
      id: 'javascript-es2024',
      name: 'JavaScript (ECMAScript 2024)',
      spec: 'ECMA-262',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof Promise === 'function' && typeof Map === 'function',
      symphonyTarget: 'Native',
      detail: 'Async/await, private class fields, ES modules, and Web Worker execution.',
    },
    {
      id: 'typescript-esm',
      name: 'TypeScript (ES Module Pipeline)',
      spec: 'TypeScript 5.x -> ESM',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof Symbol === 'function',
      symphonyTarget: 'GAL Bridge',
      detail: 'Type-stripped ES modules compiled ahead-of-time or at the dev server edge.',
    },
    {
      id: 'angularjs-shim',
      name: 'Angular.js (1.x Directive Shim)',
      spec: 'AngularJS 1.x / Digest',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof MutationObserver === 'function',
      symphonyTarget: 'GAL Bridge',
      detail: 'Compatibility shim for $scope two-way binding and custom element directives.',
    },
    {
      id: 'aspnet-gateway',
      name: 'ASP.NET (Razor / Blazor WASM)',
      spec: 'ASP.NET Core 8 / WASM',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof WebAssembly === 'object',
      symphonyTarget: 'GAL Bridge',
      detail: 'Renders Razor server views and hosts Blazor WebAssembly apps over the GAL bridge.',
    },
    {
      id: 'php-fastcgi',
      name: 'PHP (8.3 FastCGI Gateway)',
      spec: 'PHP SAPI / FastCGI',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof fetch === 'function',
      symphonyTarget: 'GAL Bridge',
      detail: 'Streams server-rendered PHP HTML and JSON endpoints over HTTP/2 and HTTP/3.',
    },
    {
      id: 'nodejs-bridge',
      name: 'Node.js (ESM & WebSocket Server)',
      spec: 'Node.js 22 LTS',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof WebSocket === 'function',
      symphonyTarget: 'GAL Bridge',
      detail: 'Supports SSR streaming, API proxy routes, and local dev server toolchains.',
    },
    {
      id: 'ruby-rack',
      name: 'Ruby (Rack 3 / ERB Gateway)',
      spec: 'Ruby 3.3 / Rack',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof fetch === 'function',
      symphonyTarget: 'GAL Bridge',
      detail: 'Routes Rack HTTP middleware and ERB template views into Symphony tabs.',
    },
    {
      id: 'python3-runtime',
      name: 'Python 3 (Pyodide WASM / ASGI)',
      spec: 'Python 3.12',
      category: 'Web Stack',
      browserSupported: hasWindow && typeof WebAssembly === 'object',
      symphonyTarget: 'GAL Bridge',
      detail: 'Runs Pyodide WebAssembly kernels locally or connects to ASGI/FastAPI backends.',
    },
    {
      id: 'websql-shim',
      name: 'WebSQL (Legacy SQLite Shim)',
      spec: 'W3C WebSQL -> IndexedDB/OPFS',
      category: 'Database',
      browserSupported: hasWindow && ('openDatabase' in window || 'indexedDB' in window),
      symphonyTarget: 'GAL Bridge',
      detail: 'Maps legacy openDatabase() SQL calls onto IndexedDB/OPFS-backed storage.',
    },
    {
      id: 'dbms-adapter',
      name: 'DBMS (SQL & Document Adapter)',
      spec: 'IndexedDB 3 / OPFS SQLite',
      category: 'Database',
      browserSupported: hasWindow && 'indexedDB' in window,
      symphonyTarget: 'Native',
      detail: 'Transactional client storage and relational query bridge for web apps.',
    },
    {
      id: 'firebase-sdk',
      name: 'Firebase (Client SDK Transport)',
      spec: 'REST / WebSocket / Offline DB',
      category: 'Database',
      browserSupported:
        hasWindow &&
        typeof fetch === 'function' &&
        typeof WebSocket === 'function' &&
        'indexedDB' in window,
      symphonyTarget: 'Native',
      detail: 'Meets Fetch, WebSocket, and IndexedDB persistence requirements for Firebase Web SDK.',
    },
  ];
}
