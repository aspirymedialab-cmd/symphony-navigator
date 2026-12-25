/**
 * Symphony Web Kit — Multi-Stack Runtime Templates & In-Memory WebSQL/DBMS Engine
 * Provides authentic starter snippets across web markup, client frameworks,
 * server gateways, and an executable in-memory SQL query evaluator.
 */

export type SandboxPresetId =
  | 'html-css'
  | 'dhtml'
  | 'javascript'
  | 'typescript'
  | 'angularjs'
  | 'aspnet'
  | 'php'
  | 'nodejs'
  | 'ruby'
  | 'python3'
  | 'websql-dbms'
  | 'firebase';

export interface SandboxPreset {
  id: SandboxPresetId;
  label: string;
  fileName: string;
  runtime: string;
  executionMode: string;
  mimeType: string;
  summary: string;
  code: string;
}

export const SANDBOX_PRESETS: SandboxPreset[] = [
  {
    id: 'html-css',
    label: 'HTML / CSS',
    fileName: 'index.html',
    runtime: 'Symphony DOM + Style Engine',
    executionMode: 'Native Live Preview',
    mimeType: 'text/html',
    summary: 'Parsed live into the Netscape/WebKit frame box tree and GAL display list.',
    code: '',
  },
  {
    id: 'dhtml',
    label: 'DHTML',
    fileName: 'dynamic.html',
    runtime: 'Symphony DOM Level 4 + CSS Transitions',
    executionMode: 'Interactive State Preview',
    mimeType: 'text/html',
    summary: 'Dynamic HTML mutates DOM classes, inline transforms, and visibility in response to events.',
    code: `<section class="dhtml-stage" id="stage">
  <header>
    <h2>Dynamic Compositor Tiles</h2>
    <button onclick="document.getElementById('stage').classList.toggle('expanded')">
      Toggle Layout Mode
    </button>
  </header>
  <div class="tile-grid">
    <article class="tile">Vulkan 1.3 Surface</article>
    <article class="tile">DirectX 12 Swapchain</article>
    <article class="tile">Metal 3 Layer</article>
  </div>
</section>

<style>
  .tile-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; transition: all 220ms ease; }
  .dhtml-stage.expanded .tile-grid { grid-template-columns: 1fr; }
  .tile { padding: 14px; border: 1px solid #cbd5e1; border-radius: 6px; font: 600 13px sans-serif; }
</style>`,
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    fileName: 'engine.mjs',
    runtime: 'ECMAScript 2024 JIT',
    executionMode: 'ESM Worker Sandbox',
    mimeType: 'text/javascript',
    summary: 'Runs asynchronously inside an isolated worker thread bridged to the GAL command queue.',
    code: `// Symphony Web Kit — ECMAScript 2024 Frame Scheduler
export class FrameScheduler {
  #frameIndex = 0;

  async submit(backend, drawCalls) {
    const start = performance.now();
    const batch = drawCalls.map((call, idx) => ({
      ...call,
      order: idx,
      frame: this.#frameIndex,
    }));

    this.#frameIndex += 1;
    return {
      backend,
      commands: batch.length,
      cpuMs: Number((performance.now() - start).toFixed(3)),
    };
  }
}

const scheduler = new FrameScheduler();
const report = await scheduler.submit('vulkan', [
  { op: 'clear', color: '#0f172a' },
  { op: 'draw', vertices: 6 },
]);
console.table(report);`,
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    fileName: 'pipeline.ts',
    runtime: 'TypeScript 5.x → ESM Stripper',
    executionMode: 'Transpiled Module',
    mimeType: 'application/typescript',
    summary: 'Type-checked contracts erased into zero-overhead ES modules for the Symphony runtime.',
    code: `export type GraphicsTarget = 'vulkan' | 'directx12' | 'metal' | 'opengl' | 'opencl' | 'orochi' | 'rtxkit';

export interface RenderPassDescriptor {
  label: string;
  target: GraphicsTarget;
  width: number;
  height: number;
  hdr?: boolean;
}

export function createCompositorPass(desc: RenderPassDescriptor): Readonly<RenderPassDescriptor> {
  if (desc.width <= 0 || desc.height <= 0) {
    throw new RangeError('Swapchain extent must be positive');
  }
  return Object.freeze({ ...desc, hdr: desc.hdr ?? true });
}

export const primaryPass = createCompositorPass({
  label: 'symphony-main-composite',
  target: 'rtxkit',
  width: 1920,
  height: 1080,
});`,
  },
  {
    id: 'angularjs',
    label: 'Angular.js',
    fileName: 'app.controller.js',
    runtime: 'Angular.js 1.x Compatibility Shim',
    executionMode: 'Legacy Two-Way Binding Bridge',
    mimeType: 'text/javascript',
    summary: 'Supports $scope digest cycles, custom directives, and IE10-era intranet dashboards.',
    code: `angular.module('symphonyPortal', [])
  .controller('BackendController', ['$scope', function ($scope) {
    $scope.platform = 'windows';
    $scope.backends = [
      { id: 'vulkan', name: 'Vulkan 1.3', shader: 'SPIR-V' },
      { id: 'directx12', name: 'DirectX 12', shader: 'HLSL SM 6.6' },
      { id: 'orochi', name: 'AMD Orochi', shader: 'HIP / CUDA' },
      { id: 'rtxkit', name: 'NVIDIA RTX Kit', shader: 'Slang RTX' },
    ];
    $scope.selectBackend = function (item) {
      $scope.active = item;
    };
  }])
  .directive('galBadge', function () {
    return {
      restrict: 'E',
      scope: { label: '@' },
      template: '<span class="gal-badge">{{label}}</span>',
    };
  });`,
  },
  {
    id: 'aspnet',
    label: 'ASP.NET',
    fileName: 'GraphicsGateway.cshtml',
    runtime: 'ASP.NET Core 8 / Razor / Blazor WASM',
    executionMode: 'HTTP Server Gateway',
    mimeType: 'text/html',
    summary: 'Renders Razor views server-side or mounts Blazor WebAssembly modules over the GAL bridge.',
    code: `@page "/symphony/status"
@using Symphony.WebKit.Gal
@model StatusPageModel

<section class="gateway-card">
  <h1>Symphony Host Gateway</h1>
  <p>Runtime OS: @Model.Platform</p>
  <p>Active API: @Model.ActiveBackend (@Model.ShaderTarget)</p>

  <table class="backend-table">
    <thead>
      <tr><th>Backend</th><th>Swapchain</th><th>Ready</th></tr>
    </thead>
    <tbody>
      @foreach (var item in Model.Adapters)
      {
        <tr>
          <td>@item.Name</td>
          <td>@item.Width x @item.Height</td>
          <td>@(item.Initialized ? "Yes" : "Idle")</td>
        </tr>
      }
    </tbody>
  </table>
</section>`,
  },
  {
    id: 'php',
    label: 'PHP',
    fileName: 'router.php',
    runtime: 'PHP 8.3 FastCGI / SAPI',
    executionMode: 'FastCGI Process Bridge',
    mimeType: 'application/x-httpd-php',
    summary: 'Dispatches server-rendered templates and JSON endpoints directly into the browser tab.',
    code: `<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

$platform = $_GET['platform'] ?? 'linux';
$routing = [
    'windows' => ['vulkan', 'directx12', 'opengl', 'opencl', 'orochi', 'rtxkit'],
    'linux'   => ['vulkan', 'opengl', 'opencl', 'orochi', 'rtxkit'],
    'macos'   => ['metal', 'opengl', 'opencl'],
];

echo json_encode([
    'engine' => 'Symphony Web Kit',
    'platform' => $platform,
    'backends' => $routing[$platform] ?? $routing['linux'],
    'webgpu_bridge' => true,
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);`,
  },
  {
    id: 'nodejs',
    label: 'Node.js',
    fileName: 'server.mjs',
    runtime: 'Node.js 22 LTS (V8 + libuv)',
    executionMode: 'Edge / Local HTTP Server',
    mimeType: 'text/javascript',
    summary: 'Handles SSR streaming, WebSocket multiplexers, and dev proxy routes for Symphony tabs.',
    code: `import http from 'node:http';

const PORT = Number(process.env.PORT ?? 3000);
const MATRIX = {
  windows: ['vulkan', 'directx12', 'opengl', 'opencl', 'orochi', 'rtxkit'],
  linux: ['vulkan', 'opengl', 'opencl', 'orochi', 'rtxkit'],
  macos: ['metal', 'opengl', 'opencl'],
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', \`http://localhost:\${PORT}\`);
  if (url.pathname === '/api/gal/matrix') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ engine: 'Symphony Web Kit', matrix: MATRIX }));
    return;
  }
  res.writeHead(404).end('Not Found');
});

server.listen(PORT, () => console.log(\`Symphony Node bridge listening on :\${PORT}\`));`,
  },
  {
    id: 'ruby',
    label: 'Ruby',
    fileName: 'config.ru',
    runtime: 'Ruby 3.3 (YJIT + Rack 3)',
    executionMode: 'Rack / ERB Gateway',
    mimeType: 'text/x-ruby',
    summary: 'Serves Rack middleware pipelines and ERB views compatible with Symphony form/session handling.',
    code: `# frozen_string_literal: true
require 'json'

class SymphonyRackApp
  BACKENDS = {
    'windows' => %w[vulkan directx12 opengl opencl orochi rtxkit],
    'linux'   => %w[vulkan opengl opencl orochi rtxkit],
    'macos'   => %w[metal opengl opencl]
  }.freeze

  def call(env)
    req = Rack::Request.new(env)
    os = req.params.fetch('os', 'windows')
    payload = { engine: 'Symphony Web Kit', os: os, backends: BACKENDS[os] || BACKENDS['linux'] }
    [200, { 'content-type' => 'application/json' }, [JSON.pretty_generate(payload)]]
  end
end

run SymphonyRackApp.new`,
  },
  {
    id: 'python3',
    label: 'Python 3',
    fileName: 'app.py',
    runtime: 'Python 3.12 (ASGI / Pyodide WASM)',
    executionMode: 'WASM or ASGI Bridge',
    mimeType: 'text/x-python',
    summary: 'Supports browser-side Pyodide WASM execution or FastAPI/ASGI backends over HTTP/3.',
    code: `from dataclasses import dataclass, asdict
import json

@dataclass(frozen=True)
class GalRoute:
    platform: str
    backend: str
    shader_target: str
    webgpu_ready: bool = True

ROUTES = [
    GalRoute("windows", "directx12", "HLSL SM 6.6"),
    GalRoute("windows", "rtxkit", "Slang RTX"),
    GalRoute("linux", "vulkan", "SPIR-V 1.6"),
    GalRoute("linux", "orochi", "HIP / CUDA"),
    GalRoute("macos", "metal", "MSL 3.2"),
]

if __name__ == "__main__":
    print(json.dumps([asdict(r) for r in ROUTES], indent=2))`,
  },
  {
    id: 'websql-dbms',
    label: 'WebSQL / DBMS',
    fileName: 'query.sql',
    runtime: 'WebSQL Shim over IndexedDB / OPFS',
    executionMode: 'Live In-Memory SQL Runner',
    mimeType: 'application/sql',
    summary: 'Run SELECT, WHERE, and ORDER BY queries directly against the engine registry table.',
    code: `SELECT backend, platform, shader_target, score
FROM symphony_backends
WHERE score >= 90
ORDER BY score DESC;`,
  },
  {
    id: 'firebase',
    label: 'Firebase',
    fileName: 'firebase.client.ts',
    runtime: 'Firebase Web SDK v11 (REST / WebSocket)',
    executionMode: 'Client SDK Compatibility Layer',
    mimeType: 'text/javascript',
    summary: 'Verifies Fetch, IndexedDB offline cache, and WebSocket transport needed by Firebase apps.',
    code: `import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, orderBy } from 'firebase/firestore';

// Compatible with Symphony's Fetch + WebSocket + IndexedDB transport layer
const app = initializeApp({
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
});

const db = getFirestore(app);

export async function loadSavedTabs() {
  const q = query(collection(db, 'symphony_tabs'), orderBy('updatedAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}`,
  },
];

export interface DbmsRow {
  backend: string;
  platform: string;
  shader_target: string;
  score: number;
  status: string;
}

export const SAMPLE_DBMS_ROWS: DbmsRow[] = [
  { backend: 'vulkan', platform: 'windows/linux', shader_target: 'SPIR-V 1.6', score: 98, status: 'native' },
  { backend: 'directx12', platform: 'windows', shader_target: 'HLSL SM 6.6', score: 96, status: 'native' },
  { backend: 'metal', platform: 'macos', shader_target: 'MSL 3.2', score: 97, status: 'native' },
  { backend: 'opengl', platform: 'cross-platform', shader_target: 'GLSL 460', score: 86, status: 'bridge' },
  { backend: 'opencl', platform: 'cross-platform', shader_target: 'OpenCL C', score: 84, status: 'compute' },
  { backend: 'orochi', platform: 'windows/linux', shader_target: 'HIP / CUDA', score: 92, status: 'dynamic' },
  { backend: 'rtxkit', platform: 'windows/linux', shader_target: 'Slang RTX', score: 99, status: 'raytraced' },
];

export interface SqlQueryResult {
  columns: string[];
  rows: Array<Record<string, string | number>>;
  elapsedMs: number;
  error?: string;
}

/**
 * Lightweight, safe in-memory SQL evaluator supporting SELECT, FROM symphony_backends,
 * optional WHERE comparisons (=, !=, >, >=, <, <=), ORDER BY (ASC/DESC), and LIMIT.
 */
export function runSampleSqlQuery(sqlInput: string): SqlQueryResult {
  const start = performance.now();
  const cleaned = sqlInput.trim().replace(/;+\s*$/, '').replace(/\s+/g, ' ');
  if (!cleaned) {
    return { columns: [], rows: [], elapsedMs: 0, error: 'Enter a SELECT query against symphony_backends.' };
  }

  const match = cleaned.match(
    /^SELECT\s+(.+?)\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+(\w+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i
  );

  if (!match) {
    return {
      columns: [],
      rows: [],
      elapsedMs: Number((performance.now() - start).toFixed(2)),
      error: 'Supported syntax: SELECT cols FROM symphony_backends [WHERE col op val] [ORDER BY col ASC|DESC] [LIMIT n].',
    };
  }

  const [, rawCols, tableName, whereClause, orderCol, orderDir, limitRaw] = match;
  if (tableName.toLowerCase() !== 'symphony_backends') {
    return {
      columns: [],
      rows: [],
      elapsedMs: Number((performance.now() - start).toFixed(2)),
      error: `Unknown table "${tableName}". Available table: symphony_backends.`,
    };
  }

  const allCols = ['backend', 'platform', 'shader_target', 'score', 'status'] as const;
  let working: Array<Record<string, string | number>> = SAMPLE_DBMS_ROWS.map((r) => ({ ...r }));

  if (whereClause) {
    const cmp = whereClause.match(/^(\w+)\s*(=|!=|>=|<=|>|<)\s*(.+)$/);
    if (!cmp) {
      return {
        columns: [],
        rows: [],
        elapsedMs: Number((performance.now() - start).toFixed(2)),
        error: `Could not parse WHERE clause "${whereClause}".`,
      };
    }
    const [, col, op, rawVal] = cmp;
    if (!(allCols as readonly string[]).includes(col)) {
      return {
        columns: [],
        rows: [],
        elapsedMs: Number((performance.now() - start).toFixed(2)),
        error: `Unknown column "${col}" in WHERE clause.`,
      };
    }
    const unquoted = rawVal.trim().replace(/^['"]|['"]$/g, '');
    const numericVal = Number(unquoted);
    const isNum = !Number.isNaN(numericVal) && unquoted !== '';

    working = working.filter((row) => {
      const cell = row[col];
      if (isNum && typeof cell === 'number') {
        if (op === '=') return cell === numericVal;
        if (op === '!=') return cell !== numericVal;
        if (op === '>') return cell > numericVal;
        if (op === '>=') return cell >= numericVal;
        if (op === '<') return cell < numericVal;
        if (op === '<=') return cell <= numericVal;
      }
      const left = String(cell).toLowerCase();
      const right = unquoted.toLowerCase();
      if (op === '=') return left === right;
      if (op === '!=') return left !== right;
      return left.localeCompare(right) >= 0;
    });
  }

  if (orderCol && (allCols as readonly string[]).includes(orderCol)) {
    const desc = orderDir?.toUpperCase() === 'DESC';
    working.sort((a, b) => {
      const av = a[orderCol];
      const bv = b[orderCol];
      const diff =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      return desc ? -diff : diff;
    });
  }

  if (limitRaw) {
    const lim = Math.max(0, Number.parseInt(limitRaw, 10));
    working = working.slice(0, lim);
  }

  if (/^COUNT\(\*\)$/i.test(rawCols.trim())) {
    return {
      columns: ['count'],
      rows: [{ count: working.length }],
      elapsedMs: Number((performance.now() - start).toFixed(2)),
    };
  }

  const columns =
    rawCols.trim() === '*'
      ? [...allCols]
      : rawCols
          .split(',')
          .map((c) => c.trim())
          .filter((c) => (allCols as readonly string[]).includes(c));

  if (columns.length === 0) {
    return {
      columns: [],
      rows: [],
      elapsedMs: Number((performance.now() - start).toFixed(2)),
      error: `No valid columns selected. Available: ${allCols.join(', ')}.`,
    };
  }

  const projected = working.map((row) => {
    const out: Record<string, string | number> = {};
    for (const c of columns) out[c] = row[c];
    return out;
  });

  return {
    columns,
    rows: projected,
    elapsedMs: Number((performance.now() - start).toFixed(2)),
  };
}
