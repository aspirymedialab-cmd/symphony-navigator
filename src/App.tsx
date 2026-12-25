/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Home,
  Moon,
  Plus,
  RotateCw,
  Sun,
  X,
} from 'lucide-react';
import { StartPageView } from './components/StartPageView';
import { WebPageView } from './components/WebPageView';

interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
}

const STORAGE_THEME_KEY = 'symphony_theme';
const HOME_URL = 'symphony://home';

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return HOME_URL;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return HOME_URL;
  }

  if (lower === 'symphony://home' || lower === 'symphony://start' || lower === 'home') {
    return HOME_URL;
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return trimmed;
  }

  if ((trimmed.includes('.') && !trimmed.includes(' ')) || lower.startsWith('localhost')) {
    const scheme = lower.startsWith('localhost') ? 'http://' : 'https://';
    return `${scheme}${trimmed}`;
  }

  // Plain words act like a default browser omnibox search
  return `https://search.yahoo.com/search?p=${encodeURIComponent(trimmed)}`;
}

function getTabTitle(url: string): string {
  if (url === HOME_URL) return 'Home';
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'search.yahoo.com') {
      const q = parsed.searchParams.get('p');
      return q ? `${q} - Search` : 'Search';
    }
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'New Tab';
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
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createTab(HOME_URL)]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [reloadNonce, setReloadNonce] = useState(0);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const [addressInput, setAddressInput] = useState<string>(
    activeTab.url === HOME_URL ? '' : activeTab.url
  );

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

  useEffect(() => {
    setAddressInput(activeTab.url === HOME_URL ? '' : activeTab.url);
  }, [activeTab.id, activeTab.url]);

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
      setAddressInput(target === HOME_URL ? '' : target);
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
    const t = createTab(HOME_URL);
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

  return (
    <div className="min-h-full flex flex-col bg-white dark:bg-[#0D1117] text-slate-900 dark:text-slate-100">
      {/* Minimal Browser Tab Strip */}
      <header className="sticky top-0 z-30 h-10 bg-slate-100/95 dark:bg-[#161B22]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 px-3">
        <div className="flex items-center gap-3 min-w-0 flex-1 h-full">
          <button
            type="button"
            onClick={() => navigateTab(HOME_URL)}
            className="font-display text-sm font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer px-1"
          >
            Symphony
          </button>

          <div className="flex items-center gap-1 overflow-x-auto h-full">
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
                      ? 'border-[#6001D2] dark:border-[#A78BFA] bg-white dark:bg-[#0D1117] text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="max-w-[160px] truncate">{tab.title}</span>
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
              className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <button
          type="button"
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={() => setDark((d) => !d)}
          className="w-7 h-7 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1117] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        >
          {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>
      </header>

      {/* Main Browser Viewport */}
      <main className="flex-1" key={`${activeTab.id}_${reloadNonce}`}>
        {activeTab.url.startsWith('http://') || activeTab.url.startsWith('https://') ? (
          <WebPageView url={activeTab.url} onNavigateInternal={navigateTab} />
        ) : (
          <StartPageView onNavigate={navigateTab} />
        )}
      </main>

      {/* IE10-Style Bottom Address Bar */}
      <footer className="sticky bottom-0 z-30 h-[52px] bg-white/95 dark:bg-[#161B22]/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5 px-4">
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
          <button
            type="button"
            aria-label="Home"
            onClick={() => navigateTab(HOME_URL)}
            className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>

        <form onSubmit={handleAddressSubmit} className="flex-1 flex items-center gap-2 min-w-0">
          <div className="relative flex-1 flex items-center min-w-0">
            <input
              type="text"
              aria-label="Address bar"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              className="w-full h-9 pl-3.5 pr-9 text-xs bg-slate-100 dark:bg-[#0D1117] border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:border-[#6001D2] dark:focus:border-[#A78BFA] text-slate-900 dark:text-slate-100"
              placeholder="Search or enter website name"
            />
            <button
              type="button"
              aria-label="Reload page"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="absolute right-2.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="submit"
            className="h-9 px-4 text-xs font-medium text-white bg-[#6001D2] hover:bg-[#5000B0] dark:bg-[#7C3AED] dark:hover:bg-[#6D28D9] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Go
          </button>
        </form>
      </footer>
    </div>
  );
}
