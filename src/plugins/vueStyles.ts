/**
 * The `<style>`s of Vue single-file components, each a stylesheet module of its own that the
 * compiled component imports. As with Vite, a `lang` (Sass, Less, Stylus) and the project's PostCSS
 * config come first, then Vue's own part (`scoped`, `v-bind()`).
 */
import { dirname } from 'node:path';

import type { PluginBuilder } from 'bun';

import { cached } from '../bundler/compileCache';
import { isDevServer } from '../bundler/pluginRoot';
import { compileSource, type Style } from '../styles/compile';
import { serveStyle } from '../styles/dev';
import { blockLanguage, styleBlockSource, type StyleSource } from '../styles/languages';
import { hasStyleSteps } from '../styles/postcssConfig';

const STYLE_NAMESPACE = 'soroe-vue-style';
const STYLE_PREFIX = 'vue-style:';

/** Short, stable id per file: Vue uses it for scoped CSS (`data-v-<id>`). */
export function scopeId(path: string): string {
  return Bun.hash(path).toString(36).slice(0, 8);
}

/** What a `<style>`'s module is named after: `css` when only Vue and Bun have to see it. */
const extensionOf = (lang = 'css'): string => (blockLanguage(lang) === 'css' ? 'css' : lang);

type StyleBlock = StyleSource & { scoped: boolean };

/** The `<style>` at `index` in the component; undefined when an edit has just removed it. */
async function styleBlock(path: string, index: number): Promise<StyleBlock | undefined> {
  const { parse } = await import('@vue/compiler-sfc');
  const { descriptor } = parse(await Bun.file(path).text(), { filename: path, sourceMap: false });
  const style = descriptor.styles[index];
  if (style === undefined) return undefined;
  const block = styleBlockSource(path, style.content, style.lang);
  if (block === undefined)
    throw new Error(`vue plugin: <style lang="${style.lang ?? ''}"> is not supported (${path})`);
  return { ...block, scoped: style.scoped === true };
}

/** Vue's part of a style, on plain CSS: `scoped` and `v-bind()`. */
async function compileSfcStyle(css: string, path: string, scoped: boolean): Promise<string> {
  const { compileStyle } = await import('@vue/compiler-sfc');
  const result = compileStyle({
    source: css,
    filename: path,
    id: `data-v-${scopeId(path)}`,
    scoped,
  });
  if (result.errors.length > 0)
    throw new AggregateError(result.errors, `vue plugin: cannot compile a style of ${path}`);
  return result.code;
}

/** A style that goes through a preprocessor or PostCSS first. */
async function compileStyleBlock(path: string, index: number, root: string): Promise<Style> {
  const block = await styleBlock(path, index);
  if (block === undefined) return { css: '', files: [], dirs: [] };
  const style = await compileSource(block, root);
  return { ...style, css: await compileSfcStyle(style.css, path, block.scoped) };
}

type StyleTag = { lang?: string; module?: string | boolean };

/**
 * The name of a `<style>`'s module after the component's path: its index, its language when a
 * preprocessor reads it first, and `.module.css` for `<style module>` (Bun then answers with the
 * class names, as for a CSS Module in a file).
 */
function styleName({ lang, module }: StyleTag, index: number): string {
  const extension = extensionOf(lang);
  const isModule = module !== undefined && module !== false;
  if (!isModule) return `${index}.${extension}`;
  return extension === 'css' ? `${index}.module.css` : `${index}.${extension}.module.css`;
}

/** The language in a name `styleName` made. */
function languageOf(name: string): string {
  const parts = name.split('.');
  return (name.endsWith('.module.css') ? parts.at(-3) : parts.at(-1)) ?? 'css';
}

/**
 * The imports of a component's styles, in their order in the file, and then the class names of its
 * `<style module>`s as Vue looks for them (`$style`, `useCssModule()`): `__cssModules`.
 */
export function styleImports(
  path: string,
  styles: StyleTag[],
): { imports: string[]; modules?: string } {
  const named: string[] = [];
  const imports = styles.map((style, i) => {
    const from = JSON.stringify(`${STYLE_PREFIX}${path}?${styleName(style, i)}`);
    if (style.module === undefined || style.module === false) return `import ${from};`;
    const key = style.module === true ? '$style' : style.module;
    named.push(`${JSON.stringify(key)}: _style_${i}`);
    return `import _style_${i} from ${from};`;
  });
  if (named.length === 0) return { imports };
  return { imports, modules: `_sfc_main.__cssModules = { ${named.join(', ')} };` };
}

export function setupVueStyles(build: PluginBuilder, root: string): void {
  build.onResolve({ filter: new RegExp(`^${STYLE_PREFIX}`, 'u') }, ({ path }) => ({
    path: path.slice(STYLE_PREFIX.length),
    namespace: STYLE_NAMESPACE,
  }));
  const dev = isDevServer(build);
  const postcss = hasStyleSteps(root);
  build.onLoad({ filter: /.*/u, namespace: STYLE_NAMESPACE }, async ({ path }) => {
    const [file = '', name = ''] = path.split('?');
    const index = Number.parseInt(name, 10);
    const resolveDir = dirname(file);
    if (postcss || languageOf(name) !== 'css') {
      // Not cached: made from more than this file
      const compile = (): Promise<Style> => compileStyleBlock(file, index, root);
      if (dev) return { contents: await serveStyle(path, root, compile), loader: 'js' };
      const { css } = await compile();
      return { contents: css, loader: 'css', resolveDir };
    }
    const { version } = await import('@vue/compiler-sfc');
    const key = ['vue-style', version, path, await Bun.file(file).text()];
    const compiled = await cached(root, key, async () => {
      const block = await styleBlock(file, index);
      const contents =
        block === undefined ? '' : await compileSfcStyle(block.source, file, block.scoped);
      return { contents, loader: 'css' };
    });
    return { ...compiled, resolveDir };
  });
}
