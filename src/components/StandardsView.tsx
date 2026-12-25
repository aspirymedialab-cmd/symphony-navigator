import React, { useMemo, useState } from 'react';
import { RefreshCw, CheckCircle2, CircleSlash2, Search } from 'lucide-react';
import { runStandardsProbe, StandardCategory, StandardProbeResult } from '../engine/standardsProbe';

const CATEGORIES: Array<'All' | StandardCategory> = [
  'All',
  'Graphics',
  'Layout',
  'Web Stack',
  'Database',
  'Web 3.5',
  'Security',
  'Concurrency',
  'Media',
];

export const StandardsView: React.FC = () => {
  const [results, setResults] = useState<StandardProbeResult[]>(() => runStandardsProbe());
  const [category, setCategory] = useState<'All' | StandardCategory>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return results.filter((item) => {
      const catOk = category === 'All' || item.category === category;
      const queryOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.spec.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [results, category, query]);

  const supportedCount = useMemo(
    () => results.filter((r) => r.browserSupported).length,
    [results]
  );

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            W3C &amp; Web 3.5 Compliance Probe
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            Live feature detection against this browser runtime: {supportedCount} of {results.length}{' '}
            probed APIs detected.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResults(runStandardsProbe())}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0078D4] hover:bg-[#006abc] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Re-run Probes
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-md">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter standards..."
            className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0078D4]"
          />
        </label>
      </div>

      <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Capability</th>
                <th className="py-3 px-4 font-medium w-44">Specification</th>
                <th className="py-3 px-4 font-medium w-28">Category</th>
                <th className="py-3 px-4 font-medium w-32">Host Runtime</th>
                <th className="py-3 px-4 font-medium w-28">Symphony Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No matching standards found for that filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 align-top">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.detail}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 align-top">
                      {item.spec}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 align-top">
                      {item.category}
                    </td>
                    <td className="py-3 px-4 align-top">
                      {item.browserSupported ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Detected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
                          <CircleSlash2 className="w-3.5 h-3.5" />
                          Unavailable
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 align-top">
                      {item.symphonyTarget}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
