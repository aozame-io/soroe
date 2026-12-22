// results/apps-*/ JSON -> APPS.md tables.
// usage: bun apps-report.ts <results-dir> <out.md> <scale>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, outFile, scale = '20'] = process.argv.slice(2);
if (!dir || !outFile) throw new Error('usage: apps-report.ts <results-dir> <out.md> <scale>');
const FWS = ['react', 'preact', 'vue', 'svelte', 'lit', 'html', 'hono'];
const NAMES: Record<string, string> = {
  react: 'React',
  preact: 'Preact',
  vue: 'Vue',
  svelte: 'Svelte',
  lit: 'Lit',
  html: 'HTML',
  hono: 'hono/jsx',
};
const SB: Record<string, string> = {
  react: 'react-vite',
  preact: 'preact-vite',
  vue: 'vue3-vite',
  svelte: 'svelte-vite',
  lit: 'web-components-vite',
  html: 'html-vite',
  hono: '—',
};
const read = (f: string): any =>
  existsSync(join(dir, f)) ? JSON.parse(readFileSync(join(dir, f), 'utf8')) : undefined;
const fws = FWS.filter((fw) => read(`${fw}.build.json`) || read(`${fw}.dev-wc.json`));
const s = (ms?: number) =>
  ms === undefined ? '—' : ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms} ms`;
const x = (a?: number, b?: number) => (a && b ? `**${(b / a).toFixed(1)}×**` : '—');
const env = read('env.json') ?? {};
const lines: string[] = [];
const p = (l = '') => lines.push(l);

p('# Real-world app catalogs: soroe vs Storybook, every framework');
p();
p(
  `Machine: ${env.cpu ?? '?'} (${env.cores ?? '?'} cores), ${env.os ?? ''}. Bun ${env.bun ?? '?'}, Node ${env.node ?? '?'}, Storybook 11.1.0 + Vite 8.4.4. soroe ${env.wc ?? ''}.`,
);
p();
p(
  `Each framework has the same shop-admin catalog (10 components: Button, TextField, StatusBadge, Modal, Tabs, OrdersTable, LoginForm, ProductCard, UserList (fetch + msw), Dashboard page; 45 stories + 10 autodocs pages; 15 play functions; theme decorator + toolbar; msw handlers). **x${scale}** = the same components ${scale} more times (a design-system-sized catalog). Storybook gets the same story files (framework \`@storybook/<fw>-vite\`, addon-docs + addon-a11y + msw-storybook-addon); soroe runs a11y checks by default.`,
);
p();
p(
  '## 1. Does every story work? (static build, every story + docs page opened in Chromium; play functions must pass)',
);
p();
p('| framework | soroe | Storybook |');
p('|---|---|---|');
for (const fw of fws) {
  const v = read(`${fw}.verify.json`);
  const cell = (r: any) =>
    r
      ? `${r.passed}/${r.total}${
          r.failed
            ? ` ❌ ${r.results
                .filter((y: any) => y.status !== 'passed')
                .map((y: any) => y.id)
                .join(', ')}`
            : ' ✅'
        }`
      : '—';
  if (!v) continue;
  p(`| ${NAMES[fw]} | ${cell(v?.wc)} | ${v?.sb ? cell(v.sb) : `— (no ${NAMES[fw]} renderer)`} |`);
}
p();
p('## 2. Static build (what CI runs) — median wall time');
p();
p(
  '| framework | stories | soroe | Storybook (cold) | Storybook (warm cache) | faster (cold) | output gzip wc / sb |',
);
p('|---|---:|---:|---:|---:|---:|---:|');
for (const fw of fws)
  for (const fx of [fw, `${fw}-x${scale}`]) {
    const b = read(`${fx}.build.json`);
    const i = read(`${fx}.index.json`);
    if (!b) continue;
    p(
      `| ${NAMES[fw]}${fx === fw ? '' : ` x${scale}`} | ${i?.stories ?? '?'} | ${s(b.wc.build.median_ms)} | ${s(b.sb_cold?.median_ms)} | ${s(b.sb_warm?.median_ms)} | ${x(b.wc.build.median_ms, b.sb_cold?.median_ms)} | ${b.wc.output.gzip_kb} KB / ${b.sb_output ? `${b.sb_output.gzip_kb} KB` : '—'} |`,
    );
  }
p();
p(
  `Peak memory (build): ${fws
    .map((fw) => {
      const b = read(`${fw}-x${scale}.build.json`);
      return b
        ? `${NAMES[fw]} x${scale} wc ${b.wc.build.peak_rss_mb} MB / sb ${b.sb_cold?.peak_rss_mb ?? '—'} MB`
        : '';
    })
    .filter(Boolean)
    .join(', ')}.`,
);
p();
p(
  '## 3. Opening the built catalog (first story painted, fresh browser cache, plain static server)',
);
p();
p('| framework | soroe | Storybook | transferred wc / sb |');
p('|---|---:|---:|---:|');
for (const fw of fws)
  for (const fx of [fw, `${fw}-x${scale}`]) {
    const l = read(`${fx}.load.json`);
    if (!l) continue;
    p(
      `| ${NAMES[fw]}${fx === fw ? '' : ` x${scale}`} | ${s(l.wc.first_story_ms)} | ${s(l.sb?.first_story_ms)} | ${l.wc.kb} KB (${l.wc.requests} req) / ${l.sb ? `${l.sb.kb} KB (${l.sb.requests} req)` : '—'} |`,
    );
  }
p();
p('## 4. Dev server (start → first story painted; save a component → change on screen)');
p();
p(
  "HMR = file written → the edited element is in the preview's DOM, timed inside the page (a MutationObserver from an init script, so a full reload is timed too). In parentheses: until Playwright's polling sees it, the number earlier reports gave.",
);
p();
p('| framework | start wc | start sb | faster | HMR wc | HMR sb |');
p('|---|---:|---:|---:|---:|---:|');
for (const fw of fws)
  for (const fx of [fw, `${fw}-x${scale}`]) {
    const w = read(`${fx}.dev-wc.json`);
    const b = read(`${fx}.dev-sb.json`);
    if (!w) continue;
    p(
      `| ${NAMES[fw]}${fx === fw ? '' : ` x${scale}`} | ${s(w.first_story_ms)} | ${s(b?.first_story_ms)} | ${x(w.first_story_ms, b?.first_story_ms)} | ${s(w.hmr_ms)}${w.hmr_poll_ms === undefined ? '' : ` (${s(w.hmr_poll_ms)})`} | ${s(b?.hmr_ms)}${b?.hmr_poll_ms === undefined ? '' : ` (${s(b.hmr_poll_ms)})`} |`,
    );
  }
p();
p('## 5. Installing the tool (empty project with the framework; cold package cache, no lockfile)');
p();
p(
  '| framework | packages wc / sb | node_modules wc / sb | npm install wc / sb | bun install wc / sb |',
);
p('|---|---:|---:|---:|---:|');
for (const fw of fws) {
  const n = read(`${fw}.install.json`);
  if (!n) continue;
  p(
    `| ${NAMES[fw]} (\`@storybook/${SB[fw]}\`) | ${n.wc.packages} / ${n.sb?.packages ?? '—'} | ${n.wc.node_modules_mb} MB / ${n.sb ? `${n.sb.node_modules_mb} MB` : '—'} | ${s(n.wc.npm_cold_ms)} / ${s(n.sb?.npm_cold_ms)} | ${s(n.wc.bun_cold_ms)} / ${s(n.sb?.bun_cold_ms)} |`,
  );
}
p();
p(
  "Without Bun on PATH, soroe's first command also downloads the Bun executable (~160 MB, once per cache). That is not in these times: `ci.ts` measures it.",
);
writeFileSync(outFile, `${lines.join('\n')}\n`);
console.log(`wrote ${outFile}`);
