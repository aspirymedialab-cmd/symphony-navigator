import React, { useMemo, useState } from 'react';
import { Check, Copy, Play, RotateCcw } from 'lucide-react';
import {
  analyzeHtmlCss,
  DEFAULT_SANDBOX_CSS,
  DEFAULT_SANDBOX_HTML,
  SymphonyDomNode,
} from '../engine/domPipeline';
import {
  runSampleSqlQuery,
  SANDBOX_PRESETS,
  SandboxPresetId,
  SAMPLE_DBMS_ROWS,
} from '../engine/runtimeTemplates';

function DomTreeNode({ node, depth = 0 }: { node: SymphonyDomNode; depth?: number }) {
  return (
    <div>
      <div
        className="flex items-baseline gap-2 py-1 text-xs font-mono hover:bg-slate-100/70 dark:hover:bg-slate-800/40 rounded px-1.5"
        style={{ paddingLeft: `${depth * 14 + 6}px` }}
      >
        <span className="text-[#0078D4] dark:text-sky-400">&lt;{node.tag}&gt;</span>
        {node.attributes.class && (
          <span className="text-slate-500 dark:text-slate-400">.{node.attributes.class}</span>
        )}
        <span className="text-slate-400 dark:text-slate-500 ml-auto tabular-nums">
          {node.boxModel.display}
        </span>
      </div>
      {node.children.map((child) => (
        <DomTreeNode key={child.id} node={child} depth={depth + 1} />
      ))}
    </div>
  );
}

const DEFAULT_SQL = SANDBOX_PRESETS.find((p) => p.id === 'websql-dbms')?.code ?? '';

export const SandboxView: React.FC = () => {
  const [presetId, setPresetId] = useState<SandboxPresetId>('html-css');
  const [html, setHtml] = useState(DEFAULT_SANDBOX_HTML);
  const [css, setCss] = useState(DEFAULT_SANDBOX_CSS);
  const [editorTab, setEditorTab] = useState<'html' | 'css'>('html');
  const [inspectorTab, setInspectorTab] = useState<'tree' | 'displaylist'>('tree');
  const [dhtmlExpanded, setDhtmlExpanded] = useState(false);

  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(SANDBOX_PRESETS.map((p) => [p.id, p.code]))
  );
  const [sqlResult, setSqlResult] = useState(() => runSampleSqlQuery(DEFAULT_SQL));
  const [copied, setCopied] = useState(false);

  const activePreset = SANDBOX_PRESETS.find((p) => p.id === presetId) ?? SANDBOX_PRESETS[0];
  const activeCode = codeDrafts[presetId] ?? activePreset.code;

  const analysis = useMemo(() => analyzeHtmlCss(html, css), [html, css]);

  const srcDoc = useMemo(
    () =>
      `<!doctype html><html><head><meta charset="utf-8" /><style>${css}</style></head><body>${html}</body></html>`,
    [html, css]
  );

  const handleReset = () => {
    if (presetId === 'html-css') {
      setHtml(DEFAULT_SANDBOX_HTML);
      setCss(DEFAULT_SANDBOX_CSS);
      return;
    }
    setCodeDrafts((prev) => ({ ...prev, [presetId]: activePreset.code }));
    if (presetId === 'websql-dbms') {
      setSqlResult(runSampleSqlQuery(activePreset.code));
    }
    if (presetId === 'dhtml') {
      setDhtmlExpanded(false);
    }
  };

  const handleCopy = async () => {
    const content = presetId === 'html-css' ? (editorTab === 'html' ? html : css) : activeCode;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Web Stack &amp; DOM Sandbox
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Inspect HTML/CSS frame trees, DHTML transitions, live WebSQL/DBMS queries, and runtime
            templates for JS, TS, Angular.js, ASP.NET, PHP, Node.js, Ruby, Python 3, and Firebase.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </header>

      {/* Stack preset switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {SANDBOX_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => setPresetId(preset.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              presetId === preset.id
                ? 'bg-[#0078D4] border-[#0078D4] text-white'
                : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {presetId === 'html-css' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Editor Pane */}
          <section className="lg:col-span-5 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-4">
                {(['html', 'css'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEditorTab(t)}
                    className={`text-xs font-medium py-1 border-b-2 transition-colors uppercase cursor-pointer ${
                      editorTab === t
                        ? 'border-[#0078D4] text-slate-900 dark:text-white'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {analysis.parseTimeMs} ms parse
              </span>
            </div>

            <textarea
              aria-label={editorTab === 'html' ? 'HTML source editor' : 'CSS source editor'}
              value={editorTab === 'html' ? html : css}
              onChange={(e) => (editorTab === 'html' ? setHtml(e.target.value) : setCss(e.target.value))}
              spellCheck={false}
              className="flex-1 min-h-[360px] w-full p-4 font-mono text-xs leading-relaxed bg-slate-50/70 dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 focus:outline-none resize-none"
            />
          </section>

          {/* Live Rendered Output + Metrics */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex-1 flex flex-col">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <span>Sandboxed viewport output</span>
                <span className="font-mono tabular-nums">
                  {analysis.nodeCount} nodes · depth {analysis.depth} · {analysis.cssRuleCount} rules
                </span>
              </div>
              <iframe
                title="Symphony Sandbox Preview"
                sandbox=""
                srcDoc={srcDoc}
                className="w-full h-[290px] bg-white border-0"
              />
            </div>

            <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setInspectorTab('tree')}
                    className={`text-xs font-medium py-1 border-b-2 transition-colors cursor-pointer ${
                      inspectorTab === 'tree'
                        ? 'border-[#0078D4] text-slate-900 dark:text-white'
                        : 'border-transparent text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Frame Box Tree
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectorTab('displaylist')}
                    className={`text-xs font-medium py-1 border-b-2 transition-colors cursor-pointer ${
                      inspectorTab === 'displaylist'
                        ? 'border-[#0078D4] text-slate-900 dark:text-white'
                        : 'border-transparent text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Display List ({analysis.displayListCount})
                  </button>
                </div>
              </div>
              <div className="p-3 max-h-48 overflow-y-auto">
                {inspectorTab === 'tree' ? (
                  analysis.root ? (
                    <DomTreeNode node={analysis.root} />
                  ) : (
                    <p className="text-xs text-slate-500 p-2">Add HTML markup to inspect the frame tree.</p>
                  )
                ) : (
                  <div className="space-y-1 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {analysis.displayList.map((entry, idx) => (
                      <div
                        key={idx}
                        className="py-0.5 border-b border-slate-100 dark:border-slate-800/60 last:border-0"
                      >
                        {entry}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Code / SQL Editor */}
          <section className="lg:col-span-6 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
              <span className="font-mono text-xs text-slate-800 dark:text-slate-200">
                {activePreset.fileName}
              </span>
              {presetId === 'websql-dbms' ? (
                <button
                  type="button"
                  onClick={() => setSqlResult(runSampleSqlQuery(activeCode))}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-[#0078D4] hover:bg-[#006abc] rounded whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  Run SQL
                </button>
              ) : (
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {activePreset.mimeType}
                </span>
              )}
            </div>

            <textarea
              aria-label={`${activePreset.label} source editor`}
              value={activeCode}
              onChange={(e) =>
                setCodeDrafts((prev) => ({ ...prev, [presetId]: e.target.value }))
              }
              spellCheck={false}
              className="flex-1 min-h-[360px] w-full p-4 font-mono text-xs leading-relaxed bg-slate-50/70 dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 focus:outline-none resize-none"
            />
          </section>

          {/* Runtime Bridge Panel / Interactive DHTML or SQL Output */}
          <section className="lg:col-span-6 flex flex-col gap-4">
            <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activePreset.label} Runtime Adapter
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {activePreset.summary}
              </p>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Target Runtime</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                    {activePreset.runtime}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Execution Mode</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                    {activePreset.executionMode}
                  </dd>
                </div>
              </dl>
            </div>

            {presetId === 'websql-dbms' ? (
              <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex-1 flex flex-col">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    Query Result (symphony_backends · {SAMPLE_DBMS_ROWS.length} rows)
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {sqlResult.elapsedMs} ms
                  </span>
                </div>
                <div className="overflow-x-auto flex-1">
                  {sqlResult.error ? (
                    <p className="p-4 text-xs text-amber-700 dark:text-amber-400 font-mono">
                      {sqlResult.error}
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-mono">
                          {sqlResult.columns.map((col) => (
                            <th key={col} className="py-2.5 px-4 font-medium">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono">
                        {sqlResult.rows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                            {sqlResult.columns.map((col) => (
                              <td
                                key={col}
                                className="py-2 px-4 text-slate-800 dark:text-slate-200 tabular-nums"
                              >
                                {row[col]}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            ) : presetId === 'dhtml' ? (
              <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex-1 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Interactive DHTML Layout Stage
                  </span>
                  <button
                    type="button"
                    onClick={() => setDhtmlExpanded((prev) => !prev)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#0078D4] hover:bg-[#006abc] rounded whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {dhtmlExpanded ? 'Switch to 3-Column Grid' : 'Toggle Layout Mode'}
                  </button>
                </div>
                <div
                  className={`grid gap-3 transition-all duration-200 ${
                    dhtmlExpanded ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
                  }`}
                >
                  <div className="p-4 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-medium text-slate-800 dark:text-slate-200">
                    Vulkan 1.3 Surface
                  </div>
                  <div className="p-4 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-medium text-slate-800 dark:text-slate-200">
                    DirectX 12 Swapchain
                  </div>
                  <div className="p-4 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-medium text-slate-800 dark:text-slate-200">
                    Metal 3 Layer
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    Symphony Engine Pipeline Mapping
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Edit the {activePreset.label} template on the left to prepare gateway handlers,
                    client components, or WASM modules. Symphony maps rendered markup and canvas
                    frames through the shared DOM compositor into Vulkan, DirectX 12, Metal, OpenGL,
                    OpenCL, AMD Orochi, or NVIDIA RTX Kit.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  MIME: {activePreset.mimeType} · Sandbox isolation active
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
