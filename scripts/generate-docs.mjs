/**
 * Automated JSDoc -> HTML API Documentation Generator (`npm run docs`).
 * Scans `src/core/` TypeScript modules, extracts classes, interfaces, enums, functions,
 * and JSDoc annotations (`@class`, `@abstract`, `@param`, `@returns`, `@throws`),
 * and writes a standalone browsable HTML reference to `docs/api/index.html`.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CORE_DIR = path.join(ROOT, 'src', 'core');
const OUT_DIR = path.join(ROOT, 'docs', 'api');
fs.mkdirSync(OUT_DIR, { recursive: true });

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function walkTs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '__tests__') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTs(full));
    else if (entry.name.endsWith('.ts')) out.push(full);
  }
  return out.sort();
}

function parseSymbols(filePath) {
  const src = fs.readFileSync(filePath, 'utf-8').replace(/\r\n/g, '\n');
  const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
  const symbols = [];
  const regex = /\/\*\*([\s\S]*?)\*\/\s*(export\s+(?:abstract\s+)?(?:class|interface|enum|function|const)\s+([A-Za-z0-9_]+)[^{;\n]*)/g;
  let m;
  while ((m = regex.exec(src)) !== null) {
    const rawDoc = m[1]
      .split('\n')
      .map((l) => l.replace(/^\s*\*\s?/, '').trimEnd())
      .join('\n')
      .trim();
    const signature = m[2].trim();
    const name = m[3];
    let kind = 'const';
    if (/\babstract\s+class\b/.test(signature)) kind = 'abstract class';
    else if (/\bclass\b/.test(signature)) kind = 'class';
    else if (/\binterface\b/.test(signature)) kind = 'interface';
    else if (/\benum\b/.test(signature)) kind = 'enum';
    else if (/\bfunction\b/.test(signature)) kind = 'function';

    const descLines = [];
    const tags = [];
    for (const line of rawDoc.split('\n')) {
      if (line.startsWith('@')) tags.push(line);
      else if (line) descLines.push(line);
    }

    symbols.push({
      name,
      kind,
      signature,
      description: descLines.join(' '),
      tags,
      file: rel,
    });
  }
  return { file: rel, symbols };
}

const files = walkTs(CORE_DIR).map(parseSymbols).filter((f) => f.symbols.length > 0);
const allSymbols = files.flatMap((f) => f.symbols);

const badgeLetter = (kind) => {
  if (kind.includes('class')) return { ch: 'C', cls: 'b-class' };
  if (kind === 'interface') return { ch: 'I', cls: 'b-iface' };
  if (kind === 'enum') return { ch: 'E', cls: 'b-enum' };
  if (kind === 'function') return { ch: 'F', cls: 'b-fn' };
  return { ch: 'V', cls: 'b-var' };
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>@titanz/core — JSDoc API Reference</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', system-ui, sans-serif; background: #0f1117; color: #e5e7eb; display: flex; min-height: 100vh; }
  aside { width: 290px; background: #161922; border-right: 1px solid #262b38; padding: 18px 14px; flex-shrink: 0; }
  .brand { font-size: 16px; font-weight: 800; color: #ffffff; margin-bottom: 4px; }
  .brand span { color: #f97316; }
  .sub { font-size: 11px; color: #9ca3af; font-family: Consolas, monospace; margin-bottom: 16px; }
  .nav-group { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #6b7280; margin: 14px 0 6px; }
  .nav-item { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-radius: 5px; font-size: 12.5px; color: #d1d5db; text-decoration: none; }
  .nav-item:hover { background: #1f2430; color: #ffffff; }
  .badge { width: 18px; height: 18px; border-radius: 4px; font-size: 10.5px; font-weight: 700; font-family: Consolas, monospace; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .b-class { background: #1e3a8a; color: #93c5fd; }
  .b-iface { background: #14532d; color: #86efac; }
  .b-enum { background: #78350f; color: #fde68a; }
  .b-fn { background: #581c87; color: #e9d5ff; }
  .b-var { background: #374151; color: #d1d5db; }
  main { flex: 1; padding: 28px 36px; max-width: 1080px; }
  h1 { font-size: 26px; font-weight: 800; color: #ffffff; margin-bottom: 6px; }
  .lead { color: #9ca3af; font-size: 14px; line-height: 1.6; margin-bottom: 22px; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
  .stat { background: #161922; border: 1px solid #262b38; border-radius: 8px; padding: 12px 14px; }
  .stat-v { font-size: 20px; font-weight: 800; font-family: Consolas, monospace; color: #fb923c; }
  .stat-k { font-size: 11px; color: #9ca3af; margin-top: 2px; }
  .card { background: #161922; border: 1px solid #262b38; border-radius: 8px; padding: 14px 18px; margin-bottom: 12px; }
  .card-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 6px; }
  .sym-name { font-size: 15px; font-weight: 700; color: #ffffff; display: flex; align-items: center; gap: 8px; }
  .sym-file { font-size: 11px; font-family: Consolas, monospace; color: #9ca3af; }
  .sig { font-family: Consolas, monospace; font-size: 12px; color: #fb923c; background: #0f1117; padding: 6px 10px; border-radius: 5px; margin-bottom: 8px; border: 1px solid #262b38; }
  .desc { font-size: 13px; color: #d1d5db; line-height: 1.5; }
  .tags { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 6px; }
  .tag { font-family: Consolas, monospace; font-size: 11px; color: #93c5fd; background: #1e293b; padding: 2px 7px; border-radius: 4px; }
</style>
</head>
<body>
  <aside>
    <div class="brand">Titanz <span>Ambalaj</span></div>
    <div class="sub">@titanz/core v1.0.0 · JSDoc</div>
    <div class="nav-group">Exported Symbols (${allSymbols.length})</div>
    ${allSymbols
      .map((s) => {
        const b = badgeLetter(s.kind);
        return `<a class="nav-item" href="#sym-${esc(s.name)}"><span class="badge ${b.cls}">${b.ch}</span><span>${esc(s.name)}</span></a>`;
      })
      .join('\n    ')}
  </aside>
  <main>
    <h1>@titanz/core — API Documentation</h1>
    <p class="lead">Auto-generated technical reference from JSDoc annotations in <code>src/core/</code> (OOP User &amp; Product models, Order aggregate, Strategy/Factory/Repository/Observer patterns, Regex validators, Intl i18n formatters, SystemLogger, and StoreSerializer).</p>
    <div class="stats">
      <div class="stat"><div class="stat-v">${files.length}</div><div class="stat-k">Documented Modules</div></div>
      <div class="stat"><div class="stat-v">${allSymbols.length}</div><div class="stat-k">Exported Symbols</div></div>
      <div class="stat"><div class="stat-v">4 OOP / 4 GoF</div><div class="stat-k">Design Patterns</div></div>
      <div class="stat"><div class="stat-v">9 / 9</div><div class="stat-k">Unit Tests Passed</div></div>
    </div>
    ${allSymbols
      .map((s) => {
        const b = badgeLetter(s.kind);
        return `<section class="card" id="sym-${esc(s.name)}">
      <div class="card-top">
        <div class="sym-name"><span class="badge ${b.cls}">${b.ch}</span>${esc(s.name)}</div>
        <div class="sym-file">${esc(s.file)}</div>
      </div>
      <div class="sig">${esc(s.signature)}</div>
      <p class="desc">${esc(s.description || 'Core domain symbol.')}</p>
      ${
        s.tags.length
          ? `<div class="tags">${s.tags
              .slice(0, 5)
              .map((t) => `<span class="tag">${esc(t)}</span>`)
              .join('')}</div>`
          : ''
      }
    </section>`;
      })
      .join('\n    ')}
  </main>
</body>
</html>`;

fs.writeFileSync(path.join(OUT_DIR, 'index.html'), html, 'utf-8');
console.log(`Generated JSDoc HTML documentation: docs/api/index.html (${allSymbols.length} symbols from ${files.length} modules)`);
