/**
 * Structured editorial content for the Symphony Web Kit portal home page.
 * Imagery references locally generated assets under /src/assets/images/.
 */

export type PortalCategory = 'Top Stories' | 'News' | 'Finance' | 'Tech' | 'Science' | 'Engine';

export interface PortalStory {
  id: string;
  category: Exclude<PortalCategory, 'Top Stories'>;
  kicker: string;
  title: string;
  summary: string;
  body: string[];
  author: string;
  source: string;
  publishedAt: string;
  readTime: string;
  image?: string;
  imageAlt?: string;
  featured?: boolean;
  internalRoute?: string;
}

export const PORTAL_HERO_IMAGE = '/src/assets/images/portal_hero_webgpu_1798195462505.jpg';

export const PORTAL_CATEGORIES: PortalCategory[] = [
  'Top Stories',
  'News',
  'Finance',
  'Tech',
  'Science',
  'Engine',
];

export const PORTAL_STORIES: PortalStory[] = [
  {
    id: 'webgpu-unified-gal',
    category: 'Tech',
    kicker: 'Featured · Graphics',
    title: 'Cross-Platform WebGPU Bridges Gain Direct Vulkan, Metal, and DirectX 12 Parity',
    summary:
      'Browser engines are converging on zero-overhead shader lowering pipelines that route identical WGSL passes to native desktop and workstation GPUs.',
    body: [
      'Next-generation browser rendering stacks are moving past legacy OpenGL-only assumptions by pairing W3C WebGPU with modular Graphics Abstraction Layers. Developers write a single WGSL pipeline while the host router dispatches directly to Vulkan 1.3 on Linux and Windows, DirectX 12 Ultimate on Windows, or Metal 3 on macOS.',
      'In addition to core rasterization backends, compute-first runtimes including OpenCL 3.0, AMD Orochi for dynamic HIP/CUDA dispatch, and NVIDIA RTX Kit neural shading modules are extending browser sandboxes into interactive ray-traced media and scientific visualization.',
      'You can inspect every translated command call and shader stage live inside Symphony Web Kit by opening the Graphics Abstraction Layer workbench or reviewing the native C++20, C#, Rust, Flutter, Kotlin, and TypeScript source files.',
    ],
    author: 'Elena Park',
    source: 'Symphony Tech Desk',
    publishedAt: '18m ago',
    readTime: '4 min read',
    image: '/src/assets/images/portal_hero_webgpu_1798195462505.jpg',
    imageAlt: 'Minimalist engineering desk displaying a geometric 3D wireframe mesh on a wide monitor by daylight windows',
    featured: true,
    internalRoute: 'symphony://graphics',
  },
  {
    id: 'silicon-raytracing',
    category: 'Tech',
    kicker: 'Hardware',
    title: 'Clustered Ray Tracing Hardware Drives Leaner Browser Shading Budgets',
    summary:
      'New silicon architectures pair cooperative vector engines with unified memory pools to cut frame-time spikes on high-DPI displays.',
    body: [
      'Workstation and desktop GPU vendors are prioritizing hardware acceleration for cluster-based geometry hierarchies and real-time denoising. Rather than shipping bloated monolithic render graphs, browser compositors can selectively offload reflections, ambient occlusion, and HDR tone-mapping.',
      'Symphony Web Kit exposes a dedicated RTX Kit and AMD Orochi routing path so engineers can compare shader targets side by side against classic Vulkan, DirectX 12, and Metal pipelines.',
    ],
    author: 'Marcus Bennett',
    source: 'Silicon Dispatch',
    publishedAt: '42m ago',
    readTime: '3 min read',
    image: '/src/assets/images/portal_story_silicon_1798195461509.jpg',
    imageAlt: 'Close-up of a silicon semiconductor wafer beside a dark anodized aluminum heatsink',
    internalRoute: 'symphony://graphics',
  },
  {
    id: 'markets-tech-open',
    category: 'Finance',
    kicker: 'Markets',
    title: 'Semiconductor and Cloud Infrastructure Indexes Lead Morning Trading',
    summary:
      'Investors weigh stronger workstation GPU shipments alongside renewed enterprise spending on open web standards and browser virtualization.',
    body: [
      'Global equity indexes opened higher across major financial centers as chipmakers and cloud compute providers reported steady demand from graphics, CAD, and interactive web workloads.',
      'Analysts noted that standards-based runtimes reducing per-platform engineering duplication continue to attract enterprise budgets heading into the next fiscal cycle.',
    ],
    author: 'David Lin',
    source: 'Harbor Financial',
    publishedAt: '1h ago',
    readTime: '3 min read',
    image: '/src/assets/images/portal_story_markets_1798195463011.jpg',
    imageAlt: 'Modern glass financial district skyline reflected in calm harbor water at golden hour',
  },
  {
    id: 'compute-corridors',
    category: 'News',
    kicker: 'Infrastructure',
    title: 'Modern Compute Facilities Shift Toward Hybrid Virtualized GPU Queues',
    summary:
      'Paravirtualized virtio-gpu transports allow isolated browser guests to achieve near-native throughput without exposing raw host drivers.',
    body: [
      'Security-conscious enterprises are pairing lightweight KVM microVMs with ring-buffer graphics forwarding. By isolating untrusted web documents inside a guest kernel while routing validated command packets to the host GPU, teams minimize attack surface without sacrificing visual smoothness.',
      'Explore the guest ring buffer and vCPU state model directly inside the Symphony KVM Console.',
    ],
    author: 'Priya Nair',
    source: 'Systems Wire',
    publishedAt: '2h ago',
    readTime: '4 min read',
    image: '/src/assets/images/portal_story_datacenter_1798195461745.jpg',
    imageAlt: 'Symmetrical corridor of matte dark server cabinets under clean linear ceiling lights',
    internalRoute: 'symphony://kvm',
  },
  {
    id: 'observatory-survey',
    category: 'Science',
    kicker: 'Astronomy',
    title: 'High-Altitude Observatories Adopt In-Browser WebAssembly Data Viewers',
    summary:
      'Astronomers stream wide-field sky survey slices directly to desktop browsers backed by Python 3 WASM kernels and GPU compute passes.',
    body: [
      'High-altitude telescope teams are replacing bespoke desktop viewers with portable browser applications powered by WebAssembly, Python 3 scientific runtimes, and WebGPU compute shaders.',
      'Collaborative review sessions can now inspect calibrated multi-wavelength plates side by side across macOS, Linux, and Windows without installing specialized local dependencies.',
    ],
    author: 'Hannah Alvarez',
    source: 'Science Daily Desk',
    publishedAt: '3h ago',
    readTime: '5 min read',
    image: '/src/assets/images/portal_story_science_1798195462623.jpg',
    imageAlt: 'White astronomical observatory dome perched above coastal clouds on a mountain ridge at dawn',
    internalRoute: 'symphony://sandbox',
  },
  {
    id: 'symphony-multilang-gal',
    category: 'Engine',
    kicker: 'Release Notes',
    title: 'Symphony Source Inspector Now Ships Rust, Flutter (Dart), and Kotlin Targets',
    summary:
      'Alongside native C++20, C# (.NET 8), and TypeScript, developers can browse, copy, and download three new cross-platform GAL implementations.',
    body: [
      'Every Graphics Abstraction Layer backend — Vulkan, DirectX 12, Metal, OpenGL, OpenCL, AMD Orochi, and NVIDIA RTX Kit — is now mirrored across six languages in the repository.',
      'Open the Source Inspector to switch languages, inspect build manifests (CMake, .csproj, Cargo, pubspec, Gradle), and download any file directly.',
    ],
    author: 'Symphony Maintainers',
    source: 'Engine Log',
    publishedAt: 'Today',
    readTime: '2 min read',
    internalRoute: 'symphony://architecture',
  },
  {
    id: 'symphony-websql-sandbox',
    category: 'Engine',
    kicker: 'Web Stack',
    title: 'Multi-Runtime Sandbox Adds Executable SQL Queries and 12 Stack Presets',
    summary:
      'Test HTML/CSS frame trees, interactive DHTML grids, in-memory WebSQL queries, and templates spanning PHP, Node.js, Ruby, ASP.NET, Angular.js, Python 3, and Firebase.',
    body: [
      'The Web Stack & DOM Sandbox brings legacy intranet compatibility and modern server-gateway runtimes into a single workbench. Switch presets to inspect execution modes, MIME types, and live SQL results over the engine registry table.',
    ],
    author: 'Symphony Maintainers',
    source: 'Engine Log',
    publishedAt: 'Today',
    readTime: '2 min read',
    internalRoute: 'symphony://sandbox',
  },
  {
    id: 'w3c-33-probes',
    category: 'Engine',
    kicker: 'Standards',
    title: 'W3C & Web 3.5 Probe Suite Expands to 33 Live Host Runtime Checks',
    summary:
      'Verify WebGPU, CSS Container Queries, OKLCH color, Web Crypto, Trusted Types, DID hooks, WebSQL shims, and Firebase transport support in one view.',
    body: [
      'Symphony runs genuine browser feature checks every time the Standards Inspector loads or refreshes, pairing host runtime availability with Symphony target routing tiers.',
    ],
    author: 'Symphony Maintainers',
    source: 'Standards Desk',
    publishedAt: 'Today',
    readTime: '2 min read',
    internalRoute: 'symphony://standards',
  },
];

export const TRENDING_TOPICS = [
  'WebGPU',
  'Vulkan 1.3',
  'NVIDIA RTX Kit',
  'AMD Orochi',
  'Metal 3',
  'DirectX 12',
  'Rust GAL',
  'Flutter & Dart',
  'WebSQL / DBMS',
  'Kotlin 2.0',
];

export interface MarketQuote {
  symbol: string;
  name: string;
  price: string;
  change: string;
  positive: boolean;
}

export const MARKET_SNAPSHOT: MarketQuote[] = [
  { symbol: '^GSPC', name: 'S&P 500', price: '5,942.18', change: '+0.62%', positive: true },
  { symbol: '^IXIC', name: 'NASDAQ', price: '19,418.50', change: '+0.94%', positive: true },
  { symbol: 'NVDA', name: 'NVIDIA', price: '142.36', change: '+2.18%', positive: true },
  { symbol: 'AMD', name: 'AMD', price: '138.92', change: '+1.05%', positive: true },
  { symbol: 'MSFT', name: 'Microsoft', price: '446.10', change: '-0.24%', positive: false },
];

export interface WeatherCity {
  city: string;
  tempF: number;
  tempC: number;
  condition: string;
  highC: number;
  lowC: number;
  humidity: string;
}

export const WEATHER_PRESETS: WeatherCity[] = [
  { city: 'Singapore', tempF: 84, tempC: 29, condition: 'Partly Cloudy', highC: 31, lowC: 25, humidity: '74%' },
  { city: 'San Francisco', tempF: 59, tempC: 15, condition: 'Clear & Breezy', highC: 17, lowC: 10, humidity: '62%' },
  { city: 'London', tempF: 48, tempC: 9, condition: 'Light Overcast', highC: 11, lowC: 6, humidity: '78%' },
  { city: 'Tokyo', tempF: 54, tempC: 12, condition: 'Crisp & Sunny', highC: 14, lowC: 7, humidity: '49%' },
];
