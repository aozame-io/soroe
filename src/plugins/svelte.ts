/**
 * Bun bundler plugin for Svelte 5: components (`.svelte`) and rune modules
 * (`.svelte.ts` / `.svelte.js`).
 *
 * List it in the project's bunfig.toml; `web-catalog dev` (Bun's dev server)
 * and `web-catalog build` both read it from there:
 *
 * ```toml
 * [serve.static]
 * plugins = ["web-catalog/plugins/svelte"]
 * ```
 *
 * `<script lang="ts">` is handled by the Svelte compiler itself. Component CSS is
 * injected by the component at runtime (`css: 'injected'`).
 */
import type { BunPlugin, PluginBuilder } from 'bun';

const transpiler = new Bun.Transpiler({ loader: 'ts' });

/** Registers the `.svelte` / `.svelte.ts` loaders (also used by the SvelteKit plugin). */
export function setupSvelte(build: PluginBuilder): void {
  build.onLoad({ filter: /\.svelte$/u }, async ({ path }) => {
    // oxlint-disable-next-line typescript/no-deprecated -- 呼ぶのは modernAst: true の版。重なった宣言の 1 つが非推奨なだけ
    const { compile } = await import('svelte/compiler');
    const result = compile(await Bun.file(path).text(), {
      filename: path,
      generate: 'client',
      css: 'injected',
      modernAst: true,
    });
    return { contents: result.js.code, loader: 'js' };
  });
  build.onLoad({ filter: /\.svelte\.[jt]s$/u }, async ({ path }) => {
    const { compileModule } = await import('svelte/compiler');
    const source = await Bun.file(path).text();
    const js = path.endsWith('.ts') ? await transpiler.transform(source) : source;
    const result = compileModule(js, { filename: path, generate: 'client' });
    return { contents: result.js.code, loader: 'js' };
  });
}

const sveltePlugin: BunPlugin = { name: 'web-catalog:svelte', setup: setupSvelte };

export default sveltePlugin;
