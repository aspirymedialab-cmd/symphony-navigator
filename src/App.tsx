/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Moon,
  Plus,
  RotateCw,
  Sun,
  X,
} from 'lucide-react';
import {
  BackendAdapterInfo,
  CommandSubmissionResult,
  DEFAULT_SYMPHONY_WGSL,
  detectHostPlatform,
  HostPlatform,
  initializeWebGPUContext,
  NativeBackendType,
  PowerPreference,
  SwapchainConfig,
  SymphonyGraphicsRouter,
  WebGPUContextState,
} from './engine/gal';
import { StartPageView } from './components/StartPageView';
import { GalWorkbenchView } from './components/GalWorkbenchView';
import { SandboxView } from './components/SandboxView';
import { KvmConsoleView } from './components/KvmConsoleView';
import { StandardsView } from './components/StandardsView';
import { ArchitectureView } from './components/ArchitectureView';
import { WebPageView } from './components/WebPageView';

interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
}

const ROUTE_TITLES: Record<string, string> = {
  'symphony://start': 'Start',
  'symphony://graphics': 'Graphics Layer',
  'symphony://sandbox': 'Sandbox',
  'symphony://kvm': 'KVM Console',
  'symphony://standards': 'Standards',
  'symphony://architecture': 'Source Code',
};

const QUICK_ROUTES = [
  { url: 'symphony://start', label: 'Start' },
  { url: 'symphony://graphics', label: 'Graphics' },
  { url: 'symphony://sandbox', label: 'Sandbox' },
  { url: 'symphony://kvm', label: 'KVM' },
  { url: 'symphony://standards', label: 'Standards' },
  { url: 'symphony://architecture', label: 'Source' },
];

const STORAGE_THEME_KEY = 'symphony_theme';
const STORAGE_PLATFORM_KEY = 'symphony_platform';
const STORAGE_BACKEND_KEY = 'symphony_backend';

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'symphony://start';

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return 'symphony://start';
  }

  if (lower.startsWith('symphony://') && ROUTE_TITLES[lower]) {
    return lower;
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return trimmed;
  }

  // Exact or prefix match for internal symphony routes without protocol
  const internalMatch = Object.keys(ROUTE_TITLES).find((r) => {
    const slug = r.replace('symphony://', '');
    return slug === lower || slug.startsWith(lower);
  });
  if (internalMatch && !trimmed.includes('.')) {
    return internalMatch;
  }

  // Treat bare domains like "example.com" or "localhost:3000" as URLs
  if (trimmed.includes('.') || lower.startsWith('localhost')) {
    const scheme = lower.startsWith('localhost') ? 'http://' : 'https://';
    return `${scheme}${trimmed}`;
  }

  return 'symphony://start';
}

function getTabTitle(url: string): string {
  if (ROUTE_TITLES[url]) return ROUTE_TITLES[url];
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'Web Page';
  }
}

function createTab(url: string): BrowserTab {
  const normalized = normalizeUrl(url);
  return {
    id: `tab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: getTabTitle(normalized),
    url: normalized,
    history: [normalized],
    historyIndex: 0,
  };
}

export default function App() {
  const routerRef = useRef<SymphonyGraphicsRouter | null>(null);
  if (!routerRef.current) {
    let savedPlatform: HostPlatform | undefined;
    let savedBackend: NativeBackendType | undefined;
    try {
      const raw = localStorage.getItem(STORAGE_PLATFORM_KEY);
      if (raw === 'windows' || raw === 'linux' || raw === 'macos') {
        savedPlatform = raw;
      }
      const rawB = localStorage.getItem(STORAGE_BACKEND_KEY);
      if (
        rawB === 'vulkan' ||
        rawB === 'metal' ||
        rawB === 'directx12' ||
        rawB === 'opengl' ||
        rawB === 'opencl' ||
        rawB === 'orochi' ||
        rawB === 'rtxkit'
      ) {
        savedBackend = rawB;
      }
    } catch {
      savedPlatform = undefined;
      savedBackend = undefined;
    }
    routerRef.current = new SymphonyGraphicsRouter(
      savedPlatform ?? detectHostPlatform(),
      savedBackend
    );
  }

  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [
    createTab('symphony://start'),
    createTab('symphony://graphics'),
    createTab('symphony://architecture'),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const [addressInput, setAddressInput] = useState<string>(activeTab.url);

  const [platform, setPlatform] = useState<HostPlatform>(() => routerRef.current!.getPlatform());
  const [activeBackend, setActiveBackend] = useState<NativeBackendType>(() =>
    routerRef.current!.getBackendType()
  );
  const [adapterInfo, setAdapterInfo] = useState<BackendAdapterInfo>(() =>
    routerRef.current!.getAdapterInfo()
  );
  const [swapchain, setSwapchain] = useState<SwapchainConfig>(() =>
    routerRef.current!.getSwapchain()
  );
  const [lastSubmission, setLastSubmission] = useState<CommandSubmissionResult | null>(() => {
    const router = routerRef.current!;
    return router.submitFrame(
      router.buildSampleSceneCommands({
        timeSec: 0,
        sceneMode: 0,
        triangleCount: 128,
        wireframe: false,
        wgslSource: DEFAULT_SYMPHONY_WGSL,
      })
    );
  });
  const [webgpuState, setWebgpuState] = useState<WebGPUContextState | null>(null);
  const [isInitializingGpu, setIsInitializingGpu] = useState(false);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [dark]);

  // Keep address bar synced when switching tabs
  useEffect(() => {
    setAddressInput(activeTab.url);
  }, [activeTab.id, activeTab.url]);

  // Initialize basic WebGPU context state once on mount so adapter metadata is populated
  useEffect(() => {
    let active = true;
    initializeWebGPUContext({
      platform,
      backend: activeBackend,
      powerPreference: 'high-performance',
    }).then((state) => {
      if (active) setWebgpuState(state);
    });
    return () => {
      active = false;
    };
  }, []);

  const submitSampleFrame = useCallback(
    (options?: {
      sceneMode?: number;
      triangleCount?: number;
      wireframe?: boolean;
      wgslSource?: string;
    }) => {
      const router = routerRef.current!;
      const commands = router.buildSampleSceneCommands({
        timeSec: Number((performance.now() / 1000).toFixed(2)),
        sceneMode: options?.sceneMode ?? 0,
        triangleCount: options?.triangleCount ?? 128,
        wireframe: options?.wireframe ?? false,
        wgslSource: options?.wgslSource ?? DEFAULT_SYMPHONY_WGSL,
      });
      setLastSubmission(router.submitFrame(commands));
    },
    []
  );

  const handleSelectPlatform = useCallback(
    async (nextPlatform: HostPlatform) => {
      const router = routerRef.current!;
      const info = router.setPlatform(nextPlatform);
      const nextBackend = router.getBackendType();
      setPlatform(nextPlatform);
      setActiveBackend(nextBackend);
      setAdapterInfo(info);
      setSwapchain(router.getSwapchain());
      try {
        localStorage.setItem(STORAGE_PLATFORM_KEY, nextPlatform);
        localStorage.setItem(STORAGE_BACKEND_KEY, nextBackend);
      } catch {
        // Ignore storage errors
      }
      submitSampleFrame();
      const gpu = await initializeWebGPUContext({
        platform: nextPlatform,
        backend: nextBackend,
        powerPreference: webgpuState?.powerPreference ?? 'high-performance',
      });
      setWebgpuState(gpu);
    },
    [submitSampleFrame, webgpuState?.powerPreference]
  );

  const handleSelectBackend = useCallback(
    async (nextBackend: NativeBackendType) => {
      const router = routerRef.current!;
      const info = router.setBackend(nextBackend);
      setActiveBackend(router.getBackendType());
      setAdapterInfo(info);
      setSwapchain(router.getSwapchain());
      try {
        localStorage.setItem(STORAGE_BACKEND_KEY, router.getBackendType());
      } catch {
        // Ignore storage errors
      }
      submitSampleFrame();
      const gpu = await initializeWebGPUContext({
        platform,
        backend: router.getBackendType(),
        powerPreference: webgpuState?.powerPreference ?? 'high-performance',
      });
      setWebgpuState(gpu);
    },
    [platform, submitSampleFrame, webgpuState?.powerPreference]
  );

  const handleUpdateSwapchain = useCallback(
    (partial: Partial<SwapchainConfig>) => {
      const router = routerRef.current!;
      const next = router.updateSwapchain(partial);
      setSwapchain(next);
      setAdapterInfo(router.getAdapterInfo());
      submitSampleFrame();
    },
    [submitSampleFrame]
  );

  const handleInitializeWebGPU = useCallback(
    async (powerPreference: PowerPreference, canvas: HTMLCanvasElement | null) => {
      setIsInitializingGpu(true);
      try {
        const result = await initializeWebGPUContext({
          platform,
          backend: activeBackend,
          powerPreference,
          canvas,
        });
        setWebgpuState(result);
      } finally {
        setIsInitializingGpu(false);
      }
    },
    [platform, activeBackend]
  );

  const navigateTab = useCallback(
    (url: string) => {
      const target = normalizeUrl(url);
      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== activeTabId) return tab;
          if (tab.url === target) return tab;
          const nextHistory = [...tab.history.slice(0, tab.historyIndex + 1), target];
          return {
            ...tab,
            url: target,
            title: getTabTitle(target),
            history: nextHistory,
            historyIndex: nextHistory.length - 1,
          };
        })
      );
      setAddressInput(target);
    },
    [activeTabId]
  );

  const goBack = () => {
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTabId || tab.historyIndex <= 0) return tab;
        const idx = tab.historyIndex - 1;
        const url = tab.history[idx];
        return { ...tab, url, title: getTabTitle(url), historyIndex: idx };
      })
    );
  };

  const goForward = () => {
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTabId || tab.historyIndex >= tab.history.length - 1) return tab;
        const idx = tab.historyIndex + 1;
        const url = tab.history[idx];
        return { ...tab, url, title: getTabTitle(url), historyIndex: idx };
      })
    );
  };

  const addTab = () => {
    const t = createTab('symphony://start');
    setTabs((prev) => [...prev, t]);
    setActiveTabId(t.id);
  };

  const closeTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTabs((prev) => {
      if (prev.length === 1) return prev;
      const idx = prev.findIndex((t) => t.id === id);
      const next = prev.filter((t) => t.id !== id);
      if (id === activeTabId) {
        const fallback = next[Math.max(0, idx - 1)];
        setActiveTabId(fallback.id);
      }
      return next;
    });
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTab(addressInput);
  };

  const renderPage = () => {
    if (activeTab.url.startsWith('http://') || activeTab.url.startsWith('https://')) {
      return <WebPageView url={activeTab.url} onNavigateInternal={navigateTab} />;
    }

    switch (activeTab.url) {
      case 'symphony://graphics':
        return (
          <GalWorkbenchView
            platform={platform}
            activeBackend={activeBackend}
            adapterInfo={adapterInfo}
            swapchain={swapchain}
            lastSubmission={lastSubmission}
            webgpuState={webgpuState}
            isInitializingGpu={isInitializingGpu}
            onSelectPlatform={handleSelectPlatform}
            onSelectBackend={handleSelectBackend}
            onUpdateSwapchain={handleUpdateSwapchain}
            onInitializeWebGPU={handleInitializeWebGPU}
            onSubmitFrame={submitSampleFrame}
          />
        );
      case 'symphony://sandbox':
        return <SandboxView />;
      case 'symphony://kvm':
        return (
          <KvmConsoleView
            platform={platform}
            activeBackend={activeBackend}
            onForwardToGal={() => submitSampleFrame({ sceneMode: 1 })}
          />
        );
      case 'symphony://standards':
        return <StandardsView />;
      case 'symphony://architecture':
        return <ArchitectureView />;
      case 'symphony://start':
      default:
        return (
          <StartPageView
            platform={platform}
            activeBackend={activeBackend}
            webgpuState={webgpuState}
            onNavigate={navigateTab}
            onSelectPlatform={handleSelectPlatform}
          />
        );
    }
  };

  return (
    <div className="min-h-full flex flex-col bg-[#F4F6F9] dark:bg-[#0D1117] text-slate-900 dark:text-slate-100">
      {/* Compact Top Bar: Brand + Tabs + Quick Routes + Theme */}
      <header className="sticky top-0 z-30 h-10 bg-white/95 dark:bg-[#161B22]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => navigateTab('symphony://start')}
            className="font-display text-sm font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Symphony Web Kit
          </button>

          <div className="flex items-center gap-1 overflow-x-auto h-10">
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              return (
                <div
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={0}
                  onClick={() => setActiveTabId(tab.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setActiveTabId(tab.id);
                  }}
                  className={`group flex items-center gap-2 px-3 h-full text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#0078D4] bg-slate-50/90 dark:bg-[#0D1117] text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="max-w-[140px] truncate">{tab.title}</span>
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Close ${tab.title}`}
                      onClick={(e) => closeTab(tab.id, e)}
                      className="opacity-50 hover:opacity-100 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              aria-label="New tab"
              onClick={addTab}
              className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <nav className="hidden lg:flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
            {QUICK_ROUTES.slice(1).map((r) => (
              <button
                key={r.url}
                type="button"
                onClick={() => navigateTab(r.url)}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-900 dark:hover:text-white ${
                  activeTab.url === r.url ? 'text-[#0078D4] dark:text-sky-400' : ''
                }`}
              >
                {r.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={() => setDark((d) => !d)}
            className="w-7 h-7 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Browser Viewport */}
      <main className="flex-1">{renderPage()}</main>

      {/* IE10-Style Bottom Address Bar */}
      <footer className="sticky bottom-0 z-30 h-[52px] bg-white/95 dark:bg-[#161B22]/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 flex items-center gap-3 px-4">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-label="Back"
            disabled={activeTab.historyIndex <= 0}
            onClick={goBack}
            className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-default transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Forward"
            disabled={activeTab.historyIndex >= activeTab.history.length - 1}
            onClick={goForward}
            className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-default transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleAddressSubmit} className="flex-1 flex items-center gap-2 min-w-0">
          <div className="relative flex-1 flex items-center min-w-0">
            <input
              type="text"
              aria-label="Bottom address bar"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              className="w-full h-9 pl-3.5 pr-9 text-xs font-mono bg-slate-100 dark:bg-[#0D1117] border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:border-[#0078D4] text-slate-900 dark:text-slate-100"
              placeholder="Enter URL (e.g. example.com or symphony://graphics)"
            />
            <button
              type="button"
              aria-label="Reload page"
              onClick={() => {
                submitSampleFrame();
                navigateTab(addressInput);
              }}
              className="absolute right-2.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="submit"
            className="h-9 px-4 text-xs font-medium text-white bg-[#0078D4] hover:bg-[#006abc] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Go
          </button>
        </form>
      </footer>
    </div>
  );
}
