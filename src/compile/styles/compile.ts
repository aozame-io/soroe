/**
 * What happens to a stylesheet before Bun bundles it, in the order Vite does it for Storybook:
 * Sass, Less or Stylus, then (in projects with a PostCSS config) `@import`s inlined and the project's PostCSS
 * plugins. Bun does the rest: CSS Modules, `url()` assets, browser prefixes, minifying.
 */
import { dirname, join } from 'node:path';

import { postcssImport } from '#vendor/postcssImport.js';

import { isRecord, stringOr } from '../../shared/guards';
import { log } from '../../shared/log';
import { type CompiledCss, readStyle, type StyleSource } from './languages';
import { compileLess } from './less';
import { findPostcssConfig, loadPostcssConfig, type PostcssConfig } from './postcssConfig';
import { findCss, findUrls, rebaseUrls } from './resolve';
import { compileSass } from './sass';
import { styleSettings } from './settings';
import { compileStylus } from './stylus';

/** A folder a stylesheet was made from (Tailwind: every file whose class names it read). */
type StyleDir = { dir: string; glob: string };
/** `files` and `dirs`: what the CSS was made from, besides the stylesheet itself. */
export type Style = { css: string; files: string[]; dirs: StyleDir[] };

type Compiler = (style: StyleSource, root: string) => CompiledCss | Promise<CompiledCss>;
const COMPILERS: Record<StyleSource['lang'], Compiler> = {
  css: ({ source }) => ({ css: source, files: [] }),
  scss: compileSass,
  sass: compileSass,
  less: compileLess,
  stylus: compileStylus,
};
/** The style as plain CSS. */
export const preprocess: Compiler = (style, root) => COMPILERS[style.lang](style, root);

const SOURCES = '**/*.{html,js,jsx,md,mdx,svelte,ts,tsx,vue}';

const configs = new Map<string, Promise<PostcssConfig | undefined>>();

function postcssConfig(root: string): Promise<PostcssConfig | undefined> {
  let config = configs.get(root);
  if (config === undefined) {
    const { postcss } = styleSettings(root);
    const file = findPostcssConfig(root);
    if (typeof postcss === 'object')
      config = loadPostcssConfig(join(root, 'vite.config'), root, postcss);
    else config = file === undefined ? Promise.resolve(undefined) : loadPostcssConfig(file, root);
    configs.set(root, config);
  }
  return config;
}

/** Reads the PostCSS config of `root` again on its next stylesheet (`soroe dev`, when it was edited). */
export function forgetPostcssConfig(root: string): void {
  configs.delete(root);
}

type Declaration = { value: string; source?: { input?: { file?: string } } };

/** `url()`s of inlined stylesheets are relative to their own file: make them so to `file`. */
const rebaseInlined = (file: string): object => ({
  postcssPlugin: 'soroe-rebase-urls',
  OnceExit(css: { walkDecls: (fn: (d: Declaration) => void) => void }) {
    css.walkDecls((decl) => {
      const from = decl.source?.input?.file;
      if (from !== undefined && from !== file && decl.value.includes('url('))
        decl.value = rebaseUrls(decl.value, dirname(from), dirname(file));
    });
  },
});

/** The files and folders that PostCSS plugins say they read (`dependency` / `dir-dependency`). */
function dependencies(messages: Record<string, unknown>[]): Pick<Style, 'files' | 'dirs'> {
  const files: string[] = [];
  const dirs: StyleDir[] = [];
  messages.forEach(({ type, file, dir, glob }) => {
    if (type === 'dependency' && typeof file === 'string') files.push(file);
    if (type === 'dir-dependency' && typeof dir === 'string')
      dirs.push({ dir, glob: stringOr(glob, '**/*') });
  });
  return { files, dirs };
}

async function runPostcss(
  css: string,
  file: string,
  root: string,
  config: PostcssConfig,
): Promise<Style> {
  const inlined: string[] = [];
  const inline = postcssImport({
    root,
    resolve(id, basedir) {
      const found = findCss(id, basedir);
      if (found === undefined) throw new Error(`cannot find "${id}", imported by ${file}`);
      return found;
    },
    async load(path) {
      inlined.push(path);
      const { css: text, files } = await preprocess(await readStyle(path), root);
      inlined.push(...files);
      return text;
    },
  });
  const plugins = [
    ...(css.includes('@import') ? [inline] : []),
    ...config.plugins,
    rebaseInlined(file),
  ];
  const result = await config
    .postcss(plugins)
    .process(css, { ...config.options, from: file, to: file, map: false });
  result.warnings().forEach((warning) => {
    log.warn(`PostCSS: ${String(warning)}`);
  });
  const { files, dirs } = dependencies(result.messages.filter(isRecord));
  return { css: result.css, files: [...inlined, ...files], dirs };
}

const found = (css: string, file: string, files: readonly string[]): string =>
  css.includes('url(') ? findUrls(css, dirname(file), files) : css;

/** The CSS of a stylesheet, or of a component's `<style>`, in the project at `root`. */
export async function compileSource(written: StyleSource, root: string): Promise<Style> {
  const early = await styleSettings(root).transform?.(written);
  const source = early === undefined ? written : { ...written, source: early.source };
  const plain = await preprocess(source, root);
  const files = [...(early?.files ?? []), ...plain.files];
  // Made from the class names in the sources (Tailwind): a new file counts too
  const dirs = early?.readsSources === true ? [{ dir: root, glob: SOURCES }] : [];
  const config = await postcssConfig(root);
  if (config === undefined) return { css: found(plain.css, source.file, files), files, dirs };
  const style = await runPostcss(plain.css, source.file, root, config);
  const all = [...new Set([...files, ...style.files])];
  return {
    css: found(style.css, source.file, all),
    files: all,
    dirs: [...dirs, ...style.dirs],
  };
}

/** The CSS of the stylesheet at `file` in the project at `root`. */
export const compileStyle = async (file: string, root: string): Promise<Style> =>
  compileSource(await readStyle(file), root);
