/**
 * Structured editorial content for the Symphony Web Kit browser start portal.
 * Imagery references locally generated assets under /src/assets/images/.
 */

export type PortalCategory = 'Top Stories' | 'News' | 'Finance' | 'Tech' | 'Science';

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
  externalUrl?: string;
}

export const PORTAL_CATEGORIES: PortalCategory[] = [
  'Top Stories',
  'News',
  'Finance',
  'Tech',
  'Science',
];

export const PORTAL_STORIES: PortalStory[] = [
  {
    id: 'webgpu-unified-gal',
    category: 'Tech',
    kicker: 'Featured · Graphics',
    title: 'Cross-Platform WebGPU Bridges Gain Direct Vulkan, Metal, and DirectX 12 Parity',
    summary:
      'Browser engines are converging on low-overhead shader pipelines that route identical passes to native desktop and workstation GPUs.',
    body: [
      'Next-generation browser rendering stacks are moving past legacy graphics-only assumptions by pairing W3C WebGPU with modular platform backends. Developers write a single shader pipeline while the browser dispatches directly to Vulkan on Linux and Windows, DirectX 12 on Windows, or Metal on macOS.',
      'In addition to core rasterization backends, compute-first runtimes and hardware ray-tracing pipelines are extending modern browsers into interactive 3D media, mapping, and scientific visualization.',
    ],
    author: 'Elena Park',
    source: 'Tech Desk',
    publishedAt: '18m ago',
    readTime: '4 min read',
    image: '/src/assets/images/portal_hero_webgpu_1798195462505.jpg',
    imageAlt: 'Minimalist engineering desk displaying a geometric 3D wireframe mesh on a wide monitor by daylight windows',
    featured: true,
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
      'Hardware efficiency gains are also helping laptops sustain smooth 120 Hz scrolling during media-heavy browsing sessions.',
    ],
    author: 'Marcus Bennett',
    source: 'Silicon Dispatch',
    publishedAt: '42m ago',
    readTime: '3 min read',
    image: '/src/assets/images/portal_story_silicon_1798195461509.jpg',
    imageAlt: 'Close-up of a silicon semiconductor wafer beside a dark anodized aluminum heatsink',
  },
  {
    id: 'markets-tech-open',
    category: 'Finance',
    kicker: 'Markets',
    title: 'Semiconductor and Cloud Infrastructure Indexes Lead Morning Trading',
    summary:
      'Investors weigh stronger workstation GPU shipments alongside renewed enterprise spending on open web standards.',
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
      'Paravirtualized graphics transports allow isolated browser sessions to achieve near-native throughput without exposing raw host drivers.',
    body: [
      'Security-conscious organizations are pairing lightweight virtualization with ring-buffer graphics forwarding. By isolating untrusted web pages while routing validated rendering commands to the host GPU, teams reduce attack surface without sacrificing visual smoothness.',
    ],
    author: 'Priya Nair',
    source: 'Systems Wire',
    publishedAt: '2h ago',
    readTime: '4 min read',
    image: '/src/assets/images/portal_story_datacenter_1798195461745.jpg',
    imageAlt: 'Symmetrical corridor of matte dark server cabinets under clean linear ceiling lights',
  },
  {
    id: 'observatory-survey',
    category: 'Science',
    kicker: 'Astronomy',
    title: 'High-Altitude Observatories Adopt In-Browser Data Viewers',
    summary:
      'Astronomers stream wide-field sky survey slices directly to desktop browsers backed by WebAssembly and GPU compute passes.',
    body: [
      'High-altitude telescope teams are replacing bespoke desktop viewers with portable browser applications powered by WebAssembly and WebGPU compute shaders.',
      'Collaborative review sessions can now inspect calibrated multi-wavelength plates side by side across macOS, Linux, and Windows without installing specialized local dependencies.',
    ],
    author: 'Hannah Alvarez',
    source: 'Science Daily Desk',
    publishedAt: '3h ago',
    readTime: '5 min read',
    image: '/src/assets/images/portal_story_science_1798195462623.jpg',
    imageAlt: 'White astronomical observatory dome perched above coastal clouds on a mountain ridge at dawn',
  },
  {
    id: 'global-shipping-outlook',
    category: 'Finance',
    kicker: 'Global Economy',
    title: 'Asian Tech Manufacturing Hubs Report Higher Q4 Export Orders',
    summary:
      'Display panels, memory modules, and networking gear led gains across regional freight corridors ahead of the new year.',
    body: [
      'Component suppliers across East and Southeast Asia reported rising order backlogs for high-refresh displays, low-power memory, and fiber-optic routing hardware.',
      'Economists expect steadier inventory cycles to carry into the first half of the year.',
    ],
    author: 'Claire Sato',
    source: 'Pacific Wire',
    publishedAt: '4h ago',
    readTime: '3 min read',
  },
  {
    id: 'open-web-privacy',
    category: 'News',
    kicker: 'Security',
    title: 'Major Browser Vendors Expand Sandboxed Site Isolation Defaults',
    summary:
      'Per-origin process boundaries and stricter cross-site storage rules continue to tighten everyday browsing privacy.',
    body: [
      'Updated browser security baselines isolate third-party frames into separate memory spaces while preserving fast tab switching and smooth media playback.',
    ],
    author: 'Owen Brooks',
    source: 'Web Standards Daily',
    publishedAt: '5h ago',
    readTime: '2 min read',
  },
];

export const TRENDING_TOPICS = [
  'WebGPU',
  'Semiconductors',
  'Vulkan',
  'NVIDIA',
  'AMD',
  'Observatory',
  'Cloud Markets',
  'Browser Privacy',
  'WebAssembly',
  'Metal',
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

export interface QuickBookmark {
  label: string;
  url: string;
}

export const QUICK_BOOKMARKS: QuickBookmark[] = [
  { label: 'Yahoo', url: 'https://www.yahoo.com' },
  { label: 'Wikipedia', url: 'https://www.wikipedia.org' },
  { label: 'BBC News', url: 'https://www.bbc.com/news' },
  { label: 'Hacker News', url: 'https://news.ycombinator.com' },
  { label: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
  { label: 'Example.com', url: 'https://example.com' },
];
