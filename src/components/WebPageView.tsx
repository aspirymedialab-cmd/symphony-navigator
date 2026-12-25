import React, { useEffect, useState } from 'react';
import { Check, Copy, Globe, RefreshCw, ShieldAlert } from 'lucide-react';

export interface WebPageViewProps {
  url: string;
  onNavigateInternal: (url: string) => void;
}

export const WebPageView: React.FC<WebPageViewProps> = ({ url, onNavigateInternal }) => {
  const [reloadKey, setReloadKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [showEmbedNotice, setShowEmbedNotice] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setShowEmbedNotice(false);
    const timer = window.setTimeout(() => {
      setShowEmbedNotice(true);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [url, reloadKey]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-92px)] min-h-[420px] bg-white dark:bg-[#0D1117]">
      {/* Subtle page info bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-slate-50 dark:bg-[#161B22] border-b border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Globe className="w-3.5 h-3.5 text-[#0078D4] dark:text-sky-400 shrink-0" />
          <span className="font-mono text-slate-700 dark:text-slate-200 truncate">{url}</span>
          {!loaded && (
            <span className="text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
              Loading…
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            Reload
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied' : 'Copy URL'}
          </button>
        </div>
      </div>

      {/* Sandboxed external webpage frame */}
      <div className="relative flex-1 bg-white">
        <iframe
          key={`${url}_${reloadKey}`}
          src={url}
          title={url}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          className="w-full h-full border-0 bg-white"
        />

        {showEmbedNotice && (
          <div className="absolute bottom-4 left-4 right-4 md:left-auto md:max-w-md bg-white/95 dark:bg-[#161B22]/95 backdrop-blur border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 text-xs shadow-sm flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-slate-600 dark:text-slate-300">
              <div className="font-medium text-slate-900 dark:text-slate-100">
                Site may restrict embedded viewing
              </div>
              <p className="leading-relaxed">
                Some sites block rendering inside iframes via{' '}
                <code className="font-mono">X-Frame-Options</code> or CSP headers. Try an
                embed-friendly URL (like <code className="font-mono">example.com</code>) or return
                to a Symphony workspace.
              </p>
              <div className="pt-1 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowEmbedNotice(false)}
                  className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateInternal('symphony://start')}
                  className="text-[#0078D4] dark:text-sky-400 font-medium hover:underline cursor-pointer"
                >
                  Go to Start
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
