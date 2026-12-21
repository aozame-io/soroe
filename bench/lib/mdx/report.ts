/** Turns $RESULTS/*.json from mdx.ts into MDX.md.   bun report.ts <results dir> */
import { join } from 'node:path';

const dir = process.argv[2] ?? '.';
const read = async (f: string) =>
  JSON.parse(await Bun.file(join(dir, f)).text()) as Record<string, any>;
const ms = (x: number) => (x >= 100 ? `${Math.round(x)} ms` : `${x.toFixed(x >= 10 ? 1 : 2)} ms`);
const engines = ['js', 'mdxjs-rs', 'satteri', 'rspress-mdx-rs'];
const compile = Object.fromEntries(
  await Promise.all(engines.map(async (e) => [e, await read(`compile-${e}.json`)])),
);
const build = await read('build.json');
const parity = await read('parity.json');
const verify = await read('verify.json').catch(() => undefined);
const label = (e: string) =>
  e === 'js'
    ? '@mdx-js/mdx 3.1.1 (with mdxPluginOptions)'
    : e === 'rspress-mdx-rs'
      ? '@rspress/mdx-rs 0.6.6 (reference)'
      : e === 'mdxjs-rs'
        ? 'mdxjs-rs 1.0.4 (napi)'
        : 'satteri 0.11.7 (default)';
const x = (e: string, k: string) =>
  e === 'js' ? '' : ` (${(compile.js[k] / compile[e][k]).toFixed(1)}×)`;

const b = compile.js.bytes;
const lines = [
  '# MDX compile: @mdx-js/mdx vs Rust',
  '',
  `Pages: small ${(b.small / 1024).toFixed(1)} KB, huge ${(b.huge / 1024).toFixed(0)} KB, project = 200 pages / ${(b.project / 1024).toFixed(0)} KB (lib/mdx/gen.ts).`,
  '',
  '## Compiler alone (in-process, median)',
  '',
  '| compiler | import | 1st small (cold) | small (warm) | huge (warm) | 200 pages, 1st pass | 200 pages (warm) |',
  '|---|---|---|---|---|---|---|',
  ...engines.map((e) => {
    const c = compile[e];
    return `| ${label(e)} | ${ms(c.cold_import_ms)} | ${ms(c.cold_first_small_ms)} | ${ms(c.warm_small_ms)}${x(e, 'warm_small_ms')} | ${ms(c.warm_huge_ms)}${x(e, 'warm_huge_ms')} | ${ms(c.project_first_pass_ms)}${x(e, 'project_first_pass_ms')} | ${ms(c.warm_project_ms)}${x(e, 'warm_project_ms')} |`;
  }),
  '',
  '## soroe end to end (examples/react + N generated MDX pages, median)',
  '',
  '| pages | compiler | `build` | dev start → ready |',
  '|---|---|---|---|',
  ...Object.entries(build)
    .filter(([k]) => k.startsWith('pages_'))
    .flatMap(([k, v]) =>
      Object.entries(v as Record<string, { build_ms: number; dev_ready_ms: number }>).map(
        ([e, r]) =>
          `| ${k.slice(6)} (+2 example pages) | ${label(e)} | ${ms(r.build_ms)} | ${ms(r.dev_ready_ms)} |`,
      ),
    ),
  '',
  '## Output parity',
  '',
  ...['mdxjs-rs', 'satteri'].map(
    (e) =>
      `- ${label(e)}: ${parity[e].same}/${parity[e].total} pages render the same markup and exports as @mdx-js/mdx${parity[e].differ.length > 0 ? `; differ: ${parity[e].differ.map((d: any) => `${d.page} → \`${String(d[e]).slice(0, 120)}\``).join(', ')}` : ''}`,
  ),
  `- @mdx-js/mdx errors (expected for the edge cases): ${parity.js_errors.map((s: string) => `\`${s.slice(0, 120)}\``).join(', ')}`,
  verify
    ? `- Browser, static build of 200 pages: pages that differ from @mdx-js/mdx's build: ${JSON.stringify(verify.differ_from_js)}; page errors: ${JSON.stringify(verify.errors)}`
    : '',
  '',
];
console.log(lines.join('\n'));
