import React, { useState } from 'react';
import { Archive, Check, Copy, Download } from 'lucide-react';
import { getSourceModulesByLanguage, SourceLanguageTab } from '../engine/sourceCatalog';
import { downloadCmakeZip } from '../engine/zipExport';

const LANGUAGE_TABS: Array<{ id: SourceLanguageTab; label: string }> = [
  { id: 'cpp', label: 'Native C++20' },
  { id: 'csharp', label: 'C# (.NET 8)' },
  { id: 'rust', label: 'Rust' },
  { id: 'flutter', label: 'Flutter (Dart)' },
  { id: 'kotlin', label: 'Kotlin' },
  { id: 'typescript', label: 'TypeScript' },
];

export const ArchitectureView: React.FC = () => {
  const [language, setLanguage] = useState<SourceLanguageTab>('cpp');
  const modules = getSourceModulesByLanguage(language);
  const [selectedId, setSelectedId] = useState(modules[0].id);
  const [copied, setCopied] = useState(false);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const activeModule = modules.find((m) => m.id === selectedId) ?? modules[0];

  const handleLanguageChange = (next: SourceLanguageTab) => {
    setLanguage(next);
    const list = getSourceModulesByLanguage(next);
    setSelectedId(list[0].id);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeModule.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeModule.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeModule.path.split('/').pop() || 'source.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportZip = (includeBindings: boolean) => {
    const { fileCount, filename } = downloadCmakeZip(includeBindings);
    setExportNote(`Exported ${filename} (${fileCount} files)`);
    setTimeout(() => setExportNote(null), 3500);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-8">
      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Architecture &amp; Native Source Inspector
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Browse, copy, and download the real native C++20, C# (.NET 8), Rust, Flutter (Dart),
              Kotlin, and TypeScript source files for Symphony Web Kit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportZip(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
              Export CMake ZIP (C++)
            </button>
            <button
              type="button"
              onClick={() => handleExportZip(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#0078D4] hover:bg-[#006abc] text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
              Export Full ZIP (All Languages)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-md">
            {LANGUAGE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleLanguageChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {exportNote && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
              {exportNote}
            </span>
          )}
        </div>
      </header>

      {/* Clean Architectural Routing Diagram */}
      <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg p-6">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
          Command Routing Topology
        </h2>
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 940 370"
            className="w-full min-w-[700px] h-auto"
            role="img"
            aria-label="Symphony Web Kit command routing diagram from DOM and WebGPU through GAL router to Vulkan, DirectX 12, Metal, OpenGL, OpenCL, AMD Orochi, and NVIDIA RTX Kit backends"
          >
            {/* Connections */}
            <path d="M 190 185 L 250 185" stroke="#64748b" strokeWidth="1.5" fill="none" />
            <path d="M 440 185 L 495 185" stroke="#64748b" strokeWidth="1.5" fill="none" />
            <path d="M 665 150 L 725 32" stroke="#0078D4" strokeWidth="1.5" fill="none" />
            <path d="M 665 162 L 725 84" stroke="#059669" strokeWidth="1.5" fill="none" />
            <path d="M 665 173 L 725 135" stroke="#0F766E" strokeWidth="1.5" fill="none" />
            <path d="M 665 185 L 725 186" stroke="#4F46E5" strokeWidth="1.5" fill="none" />
            <path d="M 665 196 L 725 238" stroke="#C2410C" strokeWidth="1.5" fill="none" />
            <path d="M 665 208 L 725 289" stroke="#BE123C" strokeWidth="1.5" fill="none" />
            <path d="M 665 220 L 725 340" stroke="#4D7C0F" strokeWidth="1.5" fill="none" />

            {/* Node 1: Netscape / WebKit DOM */}
            <rect x="10" y="140" width="180" height="90" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
            <text x="100" y="174" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0f172a">
              DOM &amp; Frame Tree
            </text>
            <text x="100" y="196" textAnchor="middle" fontSize="11" fill="#475569">
              Netscape / WebKit Offshoot
            </text>
            <text x="100" y="214" textAnchor="middle" fontSize="10" fill="#64748b">
              Display List + KVM virtio-gpu
            </text>

            {/* Node 2: WebGPU Context */}
            <rect x="250" y="140" width="190" height="90" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
            <text x="345" y="174" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0f172a">
              WebGPU Context
            </text>
            <text x="345" y="196" textAnchor="middle" fontSize="11" fill="#475569">
              navigator.gpu / GAL Bridge
            </text>
            <text x="345" y="214" textAnchor="middle" fontSize="10" fill="#64748b">
              WGSL Shaders + Swapchain
            </text>

            {/* Node 3: GAL Router */}
            <rect x="495" y="140" width="170" height="90" rx="8" fill="#0f172a" stroke="#0f172a" strokeWidth="1.5" />
            <text x="580" y="174" textAnchor="middle" fontSize="13" fontWeight="600" fill="#ffffff">
              GAL Router
            </text>
            <text x="580" y="196" textAnchor="middle" fontSize="9.5" fill="#cbd5e1">
              C++ · C# · Rust · Dart · Kt · TS
            </text>
            <text x="580" y="214" textAnchor="middle" fontSize="10" fill="#94a3b8">
              Platform &amp; API Dispatch
            </text>

            {/* Right column: 7 Native Backends */}
            <rect x="725" y="12" width="205" height="40" rx="6" fill="#eff6ff" stroke="#0078D4" strokeWidth="1.4" />
            <text x="827" y="30" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#0078D4">Vulkan 1.3 · SPIR-V</text>
            <text x="827" y="45" textAnchor="middle" fontSize="9.5" fill="#1e3a8a">Windows · Linux</text>

            <rect x="725" y="64" width="205" height="40" rx="6" fill="#ecfdf5" stroke="#059669" strokeWidth="1.4" />
            <text x="827" y="82" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#047857">DirectX 12 · HLSL SM 6.6</text>
            <text x="827" y="97" textAnchor="middle" fontSize="9.5" fill="#065f46">Windows (DXGI 1.6)</text>

            <rect x="725" y="115" width="205" height="40" rx="6" fill="#f0fdfa" stroke="#0F766E" strokeWidth="1.4" />
            <text x="827" y="133" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#0F766E">Metal 3 · MSL 3.2</text>
            <text x="827" y="148" textAnchor="middle" fontSize="9.5" fill="#115e59">macOS (CAMetalLayer)</text>

            <rect x="725" y="166" width="205" height="40" rx="6" fill="#eef2ff" stroke="#4F46E5" strokeWidth="1.4" />
            <text x="827" y="184" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#4338CA">OpenGL 4.6 · GLSL 460</text>
            <text x="827" y="199" textAnchor="middle" fontSize="9.5" fill="#312e81">Windows · Linux · macOS</text>

            <rect x="725" y="218" width="205" height="40" rx="6" fill="#fff7ed" stroke="#C2410C" strokeWidth="1.4" />
            <text x="827" y="236" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#C2410C">OpenCL 3.0 · Compute C</text>
            <text x="827" y="251" textAnchor="middle" fontSize="9.5" fill="#7c2d12">Windows · Linux · macOS</text>

            <rect x="725" y="269" width="205" height="40" rx="6" fill="#fff1f2" stroke="#BE123C" strokeWidth="1.4" />
            <text x="827" y="287" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#BE123C">AMD Orochi · HIP / CUDA</text>
            <text x="827" y="302" textAnchor="middle" fontSize="9.5" fill="#881337">Windows · Linux (Dynamic)</text>

            <rect x="725" y="320" width="205" height="40" rx="6" fill="#f7fee7" stroke="#4D7C0F" strokeWidth="1.4" />
            <text x="827" y="338" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#3F6212">NVIDIA RTX Kit · Slang</text>
            <text x="827" y="353" textAnchor="middle" fontSize="9.5" fill="#365314">RTXDI · RTXGI · NRD</text>
          </svg>
        </div>
      </section>

      {/* Source Browser */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 space-y-2">
          {modules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => setSelectedId(mod.id)}
              className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                activeModule.id === mod.id
                  ? 'bg-white dark:bg-[#161B22] border-[#0078D4] dark:border-sky-500'
                  : 'bg-white/60 dark:bg-[#161B22]/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {mod.title}
              </div>
              <div className="font-mono text-[11px] text-[#0078D4] dark:text-sky-400 mt-1">
                {mod.path}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                {mod.role}
              </p>
            </button>
          ))}
        </aside>

        <div className="lg:col-span-8 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
            <div className="font-mono text-xs text-slate-800 dark:text-slate-200">
              {activeModule.path}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-[#0078D4] hover:bg-[#006abc] text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>

          <pre className="p-5 overflow-auto max-h-[600px] text-xs font-mono leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50/70 dark:bg-[#0D1117]">
            {activeModule.code}
          </pre>
        </div>
      </section>
    </div>
  );
};
