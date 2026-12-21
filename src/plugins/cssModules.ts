/**
 * CSS Modules (`*.module.css`) as plain JS modules: the class-name map is exported and the
 * CSS is added to the page with a `<style>` (replaced when the file changes).
 *
 * Why: Bun 1.5.0's dev server drops the default import of a CSS Module when HMR is on
 * (`styles` is undefined in the browser; `Bun.build` and HMR-less serving are fine), so this
 * only applies to the dev server.
 * `soroe dev` adds it to every project (devBunfig.ts), and the Next.js plugin includes it, so
 * components that use CSS Modules render in the dev server. Remove it once Bun fixes the dev server.
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { BunPlugin, PluginBuilder } from 'bun';

/** Bundles one CSS Module with Bun itself, so class names and `composes` match `Bun.build`. */
export async function compileCssModule(path: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-css-module-'));
  try {
    const entry = join(dir, 'entry.js');
    await Bun.write(entry, `export { default } from ${JSON.stringify(path)};\n`);
    const result = await Bun.build({ entrypoints: [entry], target: 'browser', format: 'esm' });
    if (!result.success) throw new AggregateError(result.logs, `cannot bundle ${path}`);
    const js = result.outputs.find((o) => o.path.endsWith('.js'));
    const css = result.outputs.find((o) => o.path.endsWith('.css'));
    const map = js === undefined ? '' : await js.text();
    const style = css === undefined ? '' : await css.text();
    const key = JSON.stringify(path);
    return `${map}
if (typeof document !== 'undefined') {
  const prev = document.querySelector('style[data-css-module=' + JSON.stringify(${key}) + ']');
  const el = prev ?? document.head.appendChild(document.createElement('style'));
  el.dataset.cssModule = ${key};
  el.textContent = ${JSON.stringify(style)};
}
`;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/**
 * Only in the dev server: `Bun.build` handles CSS Modules itself (and would wait forever on
 * the nested build). The dev server's plugin config has no `entrypoints`.
 */
export function setupCssModules(build: PluginBuilder): void {
  const config: unknown = build.config;
  if (typeof config === 'object' && config !== null && 'entrypoints' in config) return;
  build.onLoad({ filter: /\.module\.css$/u }, async ({ path }) => ({
    contents: await compileCssModule(path),
    loader: 'js',
  }));
}

const cssModulesPlugin: BunPlugin = { name: 'soroe:css-modules', setup: setupCssModules };

export default cssModulesPlugin;
