/**
 * Output parity: compiles each page with every engine, runs the module with a tiny string JSX
 * runtime (imports replaced by stubs that render as <Name ...props>), and compares the rendered
 * markup and the exported names with @mdx-js/mdx's. Pages: the generated corpora + every .mdx in
 * the soroe checkout (WC_DIR) + edge cases below.
 *   bun parity.ts → JSON on stdout { engine: { same, differ: [{ page, js, other }], errors } }
 */
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { type EngineName, ENGINES, load } from './engines.ts';
import { huge, project, small } from './gen.ts';

const { WC_DIR } = process.env;
const TMP = join(process.env.WORK ?? '/tmp/wc-bench-mdx', 'parity');
await rm(TMP, { recursive: true, force: true });
await mkdir(TMP, { recursive: true });

const RUNTIME = join(TMP, 'jsx-runtime.mjs');
await Bun.write(
  RUNTIME,
  `const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const render = (n) => n == null || n === false || n === true ? '' : Array.isArray(n) ? n.map(render).join('') : typeof n === 'object' && n.__el ? n.html : esc(n);
const attr = (props) => Object.keys(props).filter((k) => k !== 'children').sort().map((k) => {
  const v = props[k];
  return ' ' + k + '=' + JSON.stringify(typeof v === 'function' ? (v.__stub ?? 'fn') : typeof v === 'object' && v !== null ? (v.__stub ?? JSON.stringify(v)) : v);
}).join('');
export function jsx(type, props) {
  if (typeof type === 'function' && !type.__stub) return type(props);
  const tag = typeof type === 'string' ? type : type === Fragment ? '' : type.__stub;
  const inner = render(props.children);
  return { __el: true, html: tag ? '<' + tag + attr(props) + '>' + inner + '</' + tag + '>' : inner };
}
export const jsxs = jsx;
export const jsxDEV = jsx;
export const Fragment = Symbol('Fragment');
export const __render = render;
export const __stub = (name) => {
  const f = () => {};
  return new Proxy(f, { get: (t, k) => k === '__stub' ? name : typeof k === 'symbol' ? undefined : __stub(name + '.' + String(k)) });
};`,
);

const IMPORT = /^import\s+(?<what>[^'"]+?)\s+from\s+(?<q>['"])(?<spec>[^'"]+)\k<q>;?/gmu;
/** Replaces every import but the JSX runtime's with stub bindings. */
const stubImports = (code: string): string =>
  `import { __stub, __render } from ${JSON.stringify(RUNTIME)};\n${code.replaceAll(
    IMPORT,
    (m, what: string, _q: string, spec: string) => {
      if (spec === RUNTIME || spec.endsWith('/jsx-runtime')) return m.replace(spec, RUNTIME);
      const names: [string, string][] = [];
      const ns = /\*\s+as\s+(?<n>[\w$]+)/u.exec(what)?.groups?.['n'];
      if (ns !== undefined) names.push([ns, ns]);
      const def = /^(?<d>[\w$]+)/u.exec(what)?.groups?.['d'];
      if (def !== undefined) names.push([def, def]);
      for (const part of /\{(?<list>[^}]*)\}/u.exec(what)?.groups?.['list']?.split(',') ?? []) {
        const [orig, local] = part.trim().split(/\s+as\s+/u);
        if (orig) names.push([local ?? orig, orig]);
      }
      return names
        .map(([local, orig]) => `const ${local} = __stub(${JSON.stringify(orig)});`)
        .join('\n');
    },
  )}`;

const EDGE: Record<string, string> = {
  'edge-esm-and-expressions.mdx': `export const a = 1;\nexport function f(x) { return x * 2 }\n\n# Value {f(a)}\n\n{/* comment */}\n\n<p>{['x','y'].map((v) => <b key={v}>{v}</b>)}</p>\n`,
  'edge-markdown.mdx': `# H1\n\nText with *em*, **strong**, \`code\`, [link](https://e.com "t"), ![img](./a.png).\n\n***\n\n> quote\n> more\n\n1. one\n2. two\n\n- a\n  - b\n\n\`\`\`js title="x"\nconst x = 1 < 2;\n\`\`\`\n\nHard  \nbreak and &amp; &copy; entities.\n`,
  'edge-jsx-text.mdx': `import { Note, Badge } from './ui';\n\n<Note>\n  Block **markdown** inside JSX.\n</Note>\n\nInline <Badge tone="info" count={3} /> and <span className="x">html</span>.\n\n<div>\n\n## Heading inside div\n\n</div>\n`,
  'edge-gfm-frontmatter.mdx': `---\ntitle: x\n---\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n~~strike~~ www.example.com [^1]\n\n- [x] done\n\n[^1]: note\n`,
  // Not output parity but behavior: what the author sees when a page is wrong.
  'edge-missing-component.mdx': `# Title\n\n<NotImported />\n`,
  'edge-syntax-error.mdx': `# Title\n\n{1 +}\n\n<div>\n`,
};

async function pages(): Promise<[string, string][]> {
  const out: [string, string][] = [
    ['gen-small.mdx', small()],
    ['gen-huge.mdx', huge()],
    ...project(12).map((p): [string, string] => [`gen-${p.name}`, p.code]),
    ...Object.entries(EDGE),
  ];
  if (WC_DIR !== undefined) {
    for await (const f of new Bun.Glob('{examples,docs,tests,e2e}/**/*.mdx').scan({
      cwd: WC_DIR,
    })) {
      if (!f.includes('node_modules'))
        out.push([`wc:${f}`, await Bun.file(join(WC_DIR, f)).text()]);
    }
  }
  return out;
}

async function run(engine: EngineName, list: [string, string][]): Promise<Map<string, string>> {
  const compile = await load(engine);
  const out = new Map<string, string>();
  let i = 0;
  for (const [name, src] of list) {
    try {
      const code = await compile(src, {
        jsxImportSource: TMP,
        baseUrl: pathToFileURL('/project/docs/page.mdx').href,
      });
      const file = join(TMP, `${engine}-${i++}.mjs`);
      await Bun.write(file, stubImports(code.replaceAll(`${TMP}/jsx-runtime`, RUNTIME)));
      const mod = (await import(file)) as Record<string, unknown> & {
        default: (p: object) => unknown;
      };
      const { __render } = (await import(RUNTIME)) as { __render: (n: unknown) => string };
      out.set(name, `exports: ${Object.keys(mod).sort().join(',')}\n${__render(mod.default({}))}`);
    } catch (error) {
      out.set(name, `ERROR ${String(error).split('\n')[0]}`);
    }
  }
  return out;
}

const list = await pages();
const base = await run('js', list);
const result: Record<string, unknown> = { pages: list.map(([n]) => n) };
for (const engine of Object.keys(ENGINES) as EngineName[]) {
  if (engine === 'js') continue;
  const other = await run(engine, list);
  const differ = list
    .map(([n]) => n)
    .filter((n) => other.get(n) !== base.get(n))
    .map((n) => ({
      page: n,
      js: base.get(n)?.slice(0, 4000),
      [engine]: other.get(n)?.slice(0, 4000),
    }));
  result[engine] = { same: list.length - differ.length, total: list.length, differ };
}
result.sample_js_render = base.get('edge-jsx-text.mdx');
result.js_errors = [...base].filter(([, v]) => v.startsWith('ERROR')).map(([n, v]) => `${n}: ${v}`);
console.log(JSON.stringify(result, null, 2));
