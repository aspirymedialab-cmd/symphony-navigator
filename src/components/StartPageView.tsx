import React from 'react';
import { ArrowRight, Code2, Cpu, Globe, Layers, ShieldCheck } from 'lucide-react';
import {
  BACKEND_LABELS,
  HostPlatform,
  NativeBackendType,
  WebGPUContextState,
} from '../engine/gal/types';
import { GraphicsViewport } from './GraphicsViewport';

export interface StartPageViewProps {
  platform: HostPlatform;
  activeBackend: NativeBackendType;
  webgpuState: WebGPUContextState | null;
  onNavigate: (url: string) => void;
  onSelectPlatform: (platform: HostPlatform) => void;
}

const PINNED_TILES = [
  {
    url: 'symphony://graphics',
    title: 'Graphics Abstraction Layer',
    description: 'Route commands across Vulkan, DX12, Metal, GL/CL, Orochi, RTX Kit, and WebGPU.',
    meta: '7 Native Backends',
    icon: Layers,
  },
  {
    url: 'symphony://sandbox',
    title: 'Layout & Shader Sandbox',
    description: 'Edit HTML and CSS to inspect the Netscape/WebKit DOM and frame box tree.',
    meta: 'DOM · CSS · Display List',
    icon: Code2,
  },
  {
    url: 'symphony://kvm',
    title: 'KVM & virtio-gpu Console',
    description: 'Dispatch guest ring-buffer commands directly into the host GAL router.',
    meta: 'virtio-gpu · Sandboxed VM',
    icon: Cpu,
  },
  {
    url: 'symphony://standards',
    title: 'W3C & Web 3.5 Inspector',
    description: 'Run live runtime feature probes for CSS, WebGPU, Crypto, and identity hooks.',
    meta: '19 Live Probes',
    icon: ShieldCheck,
  },
  {
    url: 'symphony://architecture',
    title: 'Engine Source & Lineage',
    description: 'Inspect, copy, and download native C++20, C# (.NET 8), and TypeScript source files.',
    meta: 'C++20 · C# · TypeScript',
    icon: Globe,
  },
];

export const StartPageView: React.FC<StartPageViewProps> = ({
  platform,
  activeBackend,
  webgpuState,
  onNavigate,
  onSelectPlatform,
}) => {

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8 md:px-10 md:py-10 space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#0078D4] dark:text-sky-400">
              Netscape &amp; Mozilla offshoot engine · Internet Explorer 10 lineage
            </p>
            <h1 className="text-3xl md:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.08]">
              Symphony Web Kit
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-[54ch]">
              A clean, high-performance browser shell pairing a hybrid WebKit/Gecko layout pipeline
              with a cross-platform Graphics Abstraction Layer targeting Vulkan, DirectX 12, Metal,
              OpenGL, OpenCL, AMD Orochi, NVIDIA RTX Kit, and WebGPU.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('symphony://graphics')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0078D4] hover:bg-[#006abc] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Graphics Layer
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('symphony://architecture')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                View GAL Source
              </button>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Active target:{' '}
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  {platform} → {BACKEND_LABELS[activeBackend]}
                </span>
                {' · '}
                <span>
                  {webgpuState
                    ? webgpuState.status === 'native-ready'
                      ? 'WebGPU native'
                      : 'WebGPU bridged'
                    : 'WebGPU idle'}
                </span>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-md">
                {(['windows', 'linux', 'macos'] as HostPlatform[]).map((os) => (
                  <button
                    key={os}
                    type="button"
                    onClick={() => onSelectPlatform(os)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer capitalize ${
                      platform === os
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {os === 'macos' ? 'macOS' : os}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <GraphicsViewport
            platform={platform}
            backend={activeBackend}
            sceneMode={0}
            heightClass="h-72 lg:h-full min-h-[280px]"
          />
        </div>
      </section>

      {/* IE10-Inspired Sharp Architectural Tile Strip */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Pinned Engine Workspaces
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Select a tile or type a symphony:// URL above
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PINNED_TILES.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.url}
                type="button"
                onClick={() => onNavigate(tile.url)}
                className="group text-left p-5 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 hover:border-[#0078D4] dark:hover:border-sky-500 rounded-lg transition-colors flex flex-col justify-between min-h-[144px] cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                    <span className="text-xs font-mono">{tile.meta}</span>
                    <Icon className="w-4 h-4 text-slate-400 group-hover:text-[#0078D4] dark:group-hover:text-sky-400 transition-colors" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {tile.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {tile.description}
                  </p>
                </div>
                <div className="pt-4 text-xs font-mono text-[#0078D4] dark:text-sky-400 flex items-center gap-1">
                  <span>{tile.url}</span>
                </div>
              </button>
            );
          })}

          <div className="p-5 bg-slate-100/80 dark:bg-[#121720] border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col justify-between min-h-[144px]">
            <div className="space-y-2">
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Routing Matrix
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Platform Backends
              </h3>
              <dl className="text-xs space-y-1.5 pt-1 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">Windows</dt>
                  <dd className="text-right">VK · DX12 · Orochi · RTX</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">Linux</dt>
                  <dd className="text-right">VK · GL/CL · Orochi · RTX</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">macOS</dt>
                  <dd className="text-right">Metal 3 · OpenGL · CL</dd>
                </div>
              </dl>
            </div>
            <div className="pt-3 text-xs text-slate-500 dark:text-slate-400">
              WebGPU context auto-bridges to active backend.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
