/**
 * Symphony Web Kit — Netscape / Mozilla Offshoot DOM & Frame Tree Pipeline
 * Parses HTML/CSS into a lightweight DOM tree and Gecko-inspired Frame Box
 * hierarchy, then emits abstract GAL display-list commands for rasterization.
 */

export interface SymphonyDomNode {
  id: string;
  tag: string;
  text: string;
  attributes: Record<string, string>;
  computedStyle: Record<string, string>;
  children: SymphonyDomNode[];
  boxModel: {
    display: string;
    padding: string;
    margin: string;
    color: string;
    background: string;
  };
}

export interface PipelineAnalysis {
  nodeCount: number;
  depth: number;
  cssRuleCount: number;
  displayListCount: number;
  root: SymphonyDomNode | null;
  parseTimeMs: number;
  displayList: string[];
}

export const DEFAULT_SANDBOX_HTML = `<article class="hero-card">
  <header class="card-head">
    <h1 class="title">Symphony Web Kit</h1>
    <p class="subtitle">WebKit-style layout with Netscape Gecko frame routing.</p>
  </header>
  <section class="grid">
    <div class="tile">
      <h2>Vulkan 1.3</h2>
      <p>Direct command buffers for Windows and Linux surfaces.</p>
    </div>
    <div class="tile accent">
      <h2>Metal 3</h2>
      <p>Unified memory TBDR rendering for macOS devices.</p>
    </div>
    <div class="tile">
      <h2>WebGPU</h2>
      <p>Async compute and WGSL shader lowering pipeline.</p>
    </div>
  </section>
</article>`;

export const DEFAULT_SANDBOX_CSS = `body {
  font-family: system-ui, sans-serif;
  background: #f1f5f9;
  color: #0f172a;
  padding: 28px;
}

.hero-card {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 28px;
}

.title {
  font-size: 28px;
  font-weight: 700;
  color: #0078d4;
  margin: 0 0 8px 0;
}

.subtitle {
  font-size: 14px;
  color: #475569;
  margin: 0 0 24px 0;
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

.tile {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 16px;
}

.tile.accent {
  background: #0f172a;
  color: #f8fafc;
  border-color: #1e293b;
}

.tile h2 {
  font-size: 15px;
  margin: 0 0 6px 0;
}

.tile p {
  font-size: 13px;
  line-height: 1.5;
  margin: 0;
  opacity: 0.85;
}`;

function parseCssRules(cssText: string): Array<{ selector: string; props: Record<string, string> }> {
  const rules: Array<{ selector: string; props: Record<string, string> }> = [];
  const blockRegex = /([^{}]+)\{([^{}]+)\}/g;
  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(cssText)) !== null) {
    const selector = match[1].trim();
    const body = match[2].trim();
    const props: Record<string, string> = {};
    body.split(';').forEach((decl) => {
      const idx = decl.indexOf(':');
      if (idx > -1) {
        const key = decl.slice(0, idx).trim().toLowerCase();
        const val = decl.slice(idx + 1).trim();
        if (key && val) {
          props[key] = val;
        }
      }
    });
    rules.push({ selector, props });
  }
  return rules;
}

function selectorMatches(el: Element, selector: string): boolean {
  const parts = selector.split(',').map((s) => s.trim());
  for (const part of parts) {
    try {
      if (el.matches(part)) {
        return true;
      }
    } catch {
      // Ignore unsupported pseudo-selectors
    }
  }
  return false;
}

export function analyzeHtmlCss(html: string, css: string): PipelineAnalysis {
  const started = performance.now();
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="__sym_root">${html}</div>`, 'text/html');
  const cssRules = parseCssRules(css);

  let nodeCount = 0;
  let maxDepth = 0;
  const displayList: string[] = [];

  function walk(el: Element, depth: number): SymphonyDomNode {
    nodeCount += 1;
    maxDepth = Math.max(maxDepth, depth);
    const id = `frame_${nodeCount}`;
    const tag = el.tagName.toLowerCase();

    const attributes: Record<string, string> = {};
    Array.from(el.attributes).forEach((attr) => {
      attributes[attr.name] = attr.value;
    });

    const computedStyle: Record<string, string> = {};
    for (const rule of cssRules) {
      if (selectorMatches(el, rule.selector)) {
        Object.assign(computedStyle, rule.props);
      }
    }

    const bg = computedStyle.background || computedStyle['background-color'] || 'transparent';
    const color = computedStyle.color || 'inherit';
    const display = computedStyle.display || (['span', 'a', 'strong', 'em'].includes(tag) ? 'inline' : 'block');

    if (tag !== 'div' || attributes.id !== '__sym_root') {
      displayList.push(
        `DrawLayerBox(${id}, <${tag}>, display=${display}, bg=${bg}, border=${computedStyle.border || 'none'})`
      );
      if (el.childNodes.length === 1 && el.childNodes[0].nodeType === Node.TEXT_NODE) {
        const txt = (el.textContent || '').trim();
        if (txt) {
          displayList.push(
            `DrawGlyphRun(${id}, "${txt.slice(0, 32)}${txt.length > 32 ? '…' : ''}", color=${color})`
          );
        }
      }
    }

    const directText = Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => (n.textContent || '').trim())
      .filter(Boolean)
      .join(' ');

    const children = Array.from(el.children).map((child) => walk(child, depth + 1));

    return {
      id,
      tag,
      text: directText,
      attributes,
      computedStyle,
      children,
      boxModel: {
        display,
        padding: computedStyle.padding || '0',
        margin: computedStyle.margin || '0',
        color,
        background: bg,
      },
    };
  }

  const rootContainer = doc.getElementById('__sym_root');
  const root = rootContainer && rootContainer.firstElementChild
    ? walk(rootContainer.firstElementChild, 1)
    : null;

  const parseTimeMs = Math.max(0.05, Number((performance.now() - started).toFixed(2)));

  return {
    nodeCount,
    depth: maxDepth,
    cssRuleCount: cssRules.length,
    displayListCount: displayList.length,
    root,
    parseTimeMs,
    displayList,
  };
}
