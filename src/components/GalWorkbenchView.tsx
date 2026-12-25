import React, { useMemo, useState } from 'react';
import { Copy, Check, Play, Pause, RefreshCw, Zap } from 'lucide-react';
import {
  BACKEND_LABELS,
  BackendAdapterInfo,
  CommandSubmissionResult,
  DEFAULT_SYMPHONY_WGSL,
  getSupportedBackendsForPlatform,
  HostPlatform,
  NativeBackendType,
  PowerPreference,
  PresentMode,
  SHADER_LABELS,
  SwapchainConfig,
  TextureFormat,
  WebGPUContextState,
} from '../engine/gal';
import { GraphicsViewport, ViewportSceneMode } from './GraphicsViewport';

export interface GalWorkbenchViewProps {
  platform: HostPlatform;
  activeBackend: NativeBackendType;
  adapterInfo: BackendAdapterInfo;
  swapchain: SwapchainConfig;
  lastSubmission: CommandSubmissionResult | null;
  webgpuState: WebGPUContextState | null;
  isInitializingGpu: boolean;
  onSelectPlatform: (platform: HostPlatform) => void;
  onSelectBackend: (backend: NativeBackendType) => void;
  onUpdateSwapchain: (partial: Partial<SwapchainConfig>) => void;
  onInitializeWebGPU: (powerPreference: PowerPreference, canvas: HTMLCanvasElement | null) => void;
  onSubmitFrame: (options: {
    sceneMode: number;
    triangleCount: number;
    wireframe: boolean;
    wgslSource: string;
  }) => void;
}

export const GalWorkbenchView: React.FC<GalWorkbenchViewProps> = ({
  platform,
  activeBackend,
  adapterInfo,
  swapchain,
  lastSubmission,
  webgpuState,
  isInitializingGpu,
  onSelectPlatform,
  onSelectBackend,
  onUpdateSwapchain,
  onInitializeWebGPU,
  onSubmitFrame,
}) => {
  const [sceneMode, setSceneMode] = useState<ViewportSceneMode>(0);
  const [wireframe, setWireframe] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [triangleCount, setTriangleCount] = useState(128);
  const [powerPref, setPowerPref] = useState<PowerPreference>('high-performance');
  const [activeTab, setActiveTab] = useState<'commands' | 'shader' | 'wgsl'>('commands');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [canvasRef, setCanvasRef] = useState<HTMLCanvasElement | null>(null);
  const [frameSample, setFrameSample] = useState({ fps: 60, renderer: 'WebGL2' as 'WebGL2' | 'Canvas2D' });

  const supportedBackends = getSupportedBackendsForPlatform(platform);

  const filteredCalls = useMemo(() => {
    if (!lastSubmission) return [];
    if (stageFilter === 'all') return lastSubmission.translatedCalls;
    return lastSubmission.translatedCalls.filter((c) => c.stage === stageFilter);
  }, [lastSubmission, stageFilter]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard may be restricted in some sandbox contexts
    }
  };

  const handleDispatch = () => {
    onSubmitFrame({
      sceneMode,
      triangleCount,
      wireframe,
      wgslSource: DEFAULT_SYMPHONY_WGSL,
    });
  };

  const shaderTabLabel = lastSubmission
    ? `Lowered ${SHADER_LABELS[lastSubmission.shaderLanguage]}`
    : 'Lowered Shader';

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-8">
      {/* Header Row */}
      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Graphics Abstraction Layer
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Routes Symphony render and compute commands across Vulkan 1.3, DirectX 12, Metal 3,
              OpenGL 4.6, OpenCL 3.0, AMD Orochi, and NVIDIA RTX Kit with WebGPU initialization.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDispatch}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0078D4] hover:bg-[#006abc] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Submit Command Frame
          </button>
        </div>

        {/* OS & Backend Selector Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">OS</span>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-md">
              {(['windows', 'linux', 'macos'] as HostPlatform[]).map((os) => (
                <button
                  key={os}
                  type="button"
                  onClick={() => onSelectPlatform(os)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    platform === os
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {os === 'windows' ? 'Windows' : os === 'linux' ? 'Linux' : 'macOS'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">API</span>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-md">
              {supportedBackends.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => onSelectBackend(b)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeBackend === b
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {BACKEND_LABELS[b]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main Split: Live Viewport + WebGPU / Adapter Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <GraphicsViewport
            platform={platform}
            backend={activeBackend}
            sceneMode={sceneMode}
            wireframe={wireframe}
            playing={playing}
            heightClass="h-[340px]"
            onCanvasReady={setCanvasRef}
            onFrameSample={(s) => setFrameSample({ fps: s.fps, renderer: s.renderer })}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-md">
              {[
                { id: 0 as ViewportSceneMode, label: 'Harmonic Core' },
                { id: 1 as ViewportSceneMode, label: 'Orbital Ring' },
                { id: 2 as ViewportSceneMode, label: 'Twisted Prism' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSceneMode(s.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sceneMode === s.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWireframe((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  wireframe
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                    : 'bg-white dark:bg-[#161B22] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                Wireframe
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161B22] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? 'Pause' : 'Play'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: WebGPU Context Init & Active Adapter */}
        <div className="lg:col-span-5 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  WebGPU Context Initialization
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Probes native <code className="font-mono">navigator.gpu</code> or binds {BACKEND_LABELS[activeBackend]}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {frameSample.fps} fps
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Power preference"
                value={powerPref}
                onChange={(e) => setPowerPref(e.target.value as PowerPreference)}
                className="px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200"
              >
                <option value="high-performance">High performance GPU</option>
                <option value="low-power">Low power integrated</option>
              </select>

              <button
                type="button"
                disabled={isInitializingGpu}
                onClick={() => onInitializeWebGPU(powerPref, canvasRef)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-[#0078D4] dark:hover:bg-[#006abc] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <Zap className="w-3.5 h-3.5" />
                {isInitializingGpu ? 'Initializing…' : 'Initialize WebGPU'}
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Active API</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {adapterInfo.apiVersion}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Shader Target</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {SHADER_LABELS[adapterInfo.shaderTarget]}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500 dark:text-slate-400">Swapchain</dt>
                <dd className="font-mono text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                  {adapterInfo.swapchainType}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Context Status</dt>
                <dd className="font-medium mt-0.5 text-slate-900 dark:text-slate-100">
                  {webgpuState
                    ? webgpuState.status === 'native-ready'
                      ? 'Native WebGPU ready'
                      : 'Bridged · ' + BACKEND_LABELS[webgpuState.activeBackend]
                    : 'Not initialized'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Init Latency</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                  {webgpuState ? `${webgpuState.initDurationMs} ms` : '—'}
                </dd>
              </div>
            </dl>

            {webgpuState && (
              <div className="rounded-md bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 max-h-28 overflow-y-auto font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300 space-y-1">
                {webgpuState.log.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 block">Format</span>
              <select
                value={swapchain.format}
                onChange={(e) => onUpdateSwapchain({ format: e.target.value as TextureFormat })}
                className="w-full px-2 py-1.5 font-mono text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
              >
                <option value="bgra8unorm">bgra8unorm</option>
                <option value="rgba8unorm">rgba8unorm</option>
                <option value="rgba16float">rgba16float</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 block">Present</span>
              <select
                value={swapchain.presentMode}
                onChange={(e) => onUpdateSwapchain({ presentMode: e.target.value as PresentMode })}
                className="w-full px-2 py-1.5 font-mono text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
              >
                <option value="fifo">fifo</option>
                <option value="mailbox">mailbox</option>
                <option value="immediate">immediate</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 block">Triangles</span>
              <input
                type="number"
                min={1}
                max={4096}
                value={triangleCount}
                onChange={(e) => setTriangleCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2 py-1.5 font-mono tabular-nums text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Translated Native API Command Stream & Lowered Shader Inspector */}
      <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4 overflow-x-auto">
            {[
              { id: 'commands' as const, label: 'Translated API Calls' },
              { id: 'shader' as const, label: shaderTabLabel },
              { id: 'wgsl' as const, label: 'Source WGSL' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-[#0078D4] text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            {activeTab === 'commands' && (
              <select
                aria-label="Filter command stage"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="px-2.5 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-700 dark:text-slate-200"
              >
                <option value="all">All stages</option>
                <option value="setup">Setup</option>
                <option value="resource">Resources</option>
                <option value="pass">Render pass</option>
                <option value="pipeline">Pipeline</option>
                <option value="draw">Draw calls</option>
                <option value="present">Present</option>
              </select>
            )}

            <button
              type="button"
              onClick={() => {
                const payload =
                  activeTab === 'commands'
                    ? filteredCalls.map((c) => c.nativeCall).join('\n')
                    : activeTab === 'shader'
                      ? lastSubmission?.shaderArtifact || ''
                      : DEFAULT_SYMPHONY_WGSL;
                handleCopy(payload, activeTab);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === activeTab ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy output
                </>
              )}
            </button>
          </div>
        </div>

        {activeTab === 'commands' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4 font-medium w-10 text-right">#</th>
                  <th className="py-2.5 px-4 font-medium w-24">Stage</th>
                  <th className="py-2.5 px-4 font-medium w-56">Abstract GAL Command</th>
                  <th className="py-2.5 px-4 font-medium">
                    Native {BACKEND_LABELS[adapterInfo.backend]} Call
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredCalls.map((call) => (
                  <tr key={call.index} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-400 align-top">
                      {call.index + 1}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 capitalize align-top">
                      {call.stage}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-800 dark:text-slate-200 align-top">
                      {call.abstractCommand}
                    </td>
                    <td className="py-2.5 px-4 align-top">
                      <code className="font-mono text-[11px] text-[#0078D4] dark:text-sky-300 break-all">
                        {call.nativeCall}
                      </code>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {call.notes}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <pre className="p-5 overflow-x-auto text-xs font-mono leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50/70 dark:bg-[#0D1117]">
            {activeTab === 'shader'
              ? lastSubmission?.shaderArtifact || 'Submit a frame to inspect lowered shader output.'
              : DEFAULT_SYMPHONY_WGSL}
          </pre>
        )}
      </section>
    </div>
  );
};
