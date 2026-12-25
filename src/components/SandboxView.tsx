import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  analyzeHtmlCss,
  DEFAULT_SANDBOX_CSS,
  DEFAULT_SANDBOX_HTML,
  SymphonyDomNode,
} from '../engine/domPipeline';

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

export const SandboxView: React.FC = () => {
  const [html, setHtml] = useState(DEFAULT_SANDBOX_HTML);
  const [css, setCss] = useState(DEFAULT_SANDBOX_CSS);
  const [editorTab, setEditorTab] = useState<'html' | 'css'>('html');
  const [inspectorTab, setInspectorTab] = useState<'tree' | 'displaylist'>('tree');

  const analysis = useMemo(() => analyzeHtmlCss(html, css), [html, css]);

  const srcDoc = useMemo(
    () => `<!doctype html><html><head><meta charset="utf-8" /><style>${css}</style></head><body>${html}</body></html>`,
    [html, css]
  );

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Layout &amp; DOM Sandbox
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Edit markup and stylesheets to trace Symphony&apos;s DOM tree, CSS rule matching, and
            GAL display-list output.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setHtml(DEFAULT_SANDBOX_HTML);
            setCss(DEFAULT_SANDBOX_CSS);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Sample
        </button>
      </header>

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
                    <div key={idx} className="py-0.5 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                      {entry}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
