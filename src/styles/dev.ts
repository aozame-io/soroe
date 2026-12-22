/**
 * Stylesheets on the dev server that Bun's own CSS support can't serve: each becomes a JS module
 * that puts its CSS on the page in a `<style>` (replaced when the CSS changes) and, for CSS Modules,
 * exports the class names. These are:
 *
 * - CSS Modules, whose default import Bun 1.5.0's dev server drops when HMR is on (`styles` is
 *   undefined in the browser; `Bun.build` and HMR-less serving are fine);
 * - Sass, Less and Stylus files, and every stylesheet of a project with a PostCSS config (compile.ts).
 *
 * The generated module lives in the OS temp dir (Bun's dev server ignores changes under
 * node_modules) and the stylesheet imports it. So when a file the CSS was made from changes, such
 * as a Sass partial or a component whose class names Tailwind read, rewriting that module
 * (`refreshStyles`) is all it takes for Bun to push the new CSS.
 */
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';

import { log } from '../log';
import { compileStyle, forgetPostcssConfig, type Style } from './compile';
import { CSS_MODULE } from './languages';
import { findPostcssConfig } from './postcssConfig';
import { externalPublicUrls } from './publicUrls';
import { rewriteUrls } from './resolve';

const VIRTUAL = 'soroe-style';

export const isCssModule = (path: string): boolean => CSS_MODULE.test(path);

/** Relative `url()`s become `data:` URLs, for CSS that ends up in a script. */
export async function inlineAssets(css: string, dir: string): Promise<string> {
  const urls = new Map<string, string>();
  rewriteUrls(css, (url) => {
    urls.set(url, '');
    return undefined;
  });
  await Promise.all(
    [...urls.keys()].map(async (url) => {
      const file = Bun.file(join(dir, url.replace(/[?#].*$/u, '')));
      if (!(await file.exists())) return;
      const data = Buffer.from(await file.arrayBuffer()).toString('base64');
      urls.set(url, `data:${file.type.replaceAll(/\s/gu, '')};base64,${data}`);
    }),
  );
  return rewriteUrls(css, (url) => {
    const data = urls.get(url);
    return data === '' ? undefined : data;
  });
}

/** Bundles compiled CSS with Bun itself, so class names and `composes` match `Bun.build`. */
async function bundle(path: string, css: string): Promise<{ js: string; css: string }> {
  const contents = await inlineAssets(css, dirname(path));
  const name = isCssModule(path) ? `${path}.module.css` : `${path}.css`;
  const result = await Bun.build({
    entrypoints: [`${VIRTUAL}:entry`],
    target: 'browser',
    format: 'esm',
    throw: false,
    plugins: [
      {
        name: 'soroe:style',
        setup(build) {
          build.onResolve({ filter: new RegExp(`^${VIRTUAL}:`, 'u') }, (args) => ({
            path: args.path.slice(VIRTUAL.length + 1),
            namespace: VIRTUAL,
          }));
          build.onLoad({ filter: /.*/u, namespace: VIRTUAL }, (args) => {
            if (args.path !== 'entry')
              return { contents, loader: 'css', resolveDir: dirname(path) };
            const from = JSON.stringify(`${VIRTUAL}:${name}`);
            return {
              contents: isCssModule(path) ? `export { default } from ${from};` : `import ${from};`,
              loader: 'js',
            };
          });
          externalPublicUrls(build);
        },
      },
    ],
  });
  if (!result.success) throw new AggregateError(result.logs, `cannot bundle ${path}`);
  const text = async (ext: string): Promise<string> =>
    (await result.outputs.find((o) => o.path.endsWith(ext))?.text()) ?? '';
  return { js: await text('.js'), css: await text('.css') };
}

/** `path` names the style: its file, with `?<n>.css` after it for a `<style>` of a component. */
type Entry = { path: string; root: string; compile: () => Promise<Style>; style: Style };
/** Styles served so far, by the generated module that holds their CSS. */
const served = new Map<string, Entry>();

/** The JS module that shows the stylesheet at `path`. */
export async function styleModule(path: string, style: Style): Promise<string> {
  const { js, css } = await bundle(path, style.css);
  const key = JSON.stringify(path);
  // A CSS Module's importers need its new class names; other styles just swap in place
  const accept = isCssModule(path) ? '' : 'if (import.meta.hot) import.meta.hot.accept();\n';
  return `${js}
if (typeof document !== 'undefined') {
  const prev = document.querySelector('style[data-soroe-style=' + JSON.stringify(${key}) + ']');
  const el = prev ?? document.head.appendChild(document.createElement('style'));
  el.dataset.soroeStyle = ${key};
  el.textContent = ${JSON.stringify(css)};
}
${accept}`;
}

const moduleFile = (path: string, root: string): string =>
  join(tmpdir(), 'soroe-styles', Bun.hash(root).toString(36), `${Bun.hash(path).toString(36)}.js`);

async function write(target: string, entry: Omit<Entry, 'style'>): Promise<void> {
  const style = await entry.compile();
  served.set(target, { ...entry, style });
  const code = await styleModule(entry.path, style);
  const prev = await Bun.file(target)
    .text()
    .catch(() => '');
  if (prev !== code) await Bun.write(target, code);
}

/** Compiles the style at `path` and returns the code Bun loads in its place. */
export async function serveStyle(
  path: string,
  root: string,
  compile = (): Promise<Style> => compileStyle(path, root),
): Promise<string> {
  const target = moduleFile(path, root);
  await write(target, { path, root, compile });
  const from = JSON.stringify(target);
  return isCssModule(path) ? `export { default } from ${from};\n` : `import ${from};\n`;
}

function madeFrom({ path, style }: Entry, file: string): boolean {
  if (file === path) return false; // Bun loads the stylesheet itself again
  return (
    style.files.includes(file) ||
    style.dirs.some(
      ({ dir, glob }) =>
        file.startsWith(dir + sep) &&
        new Bun.Glob(glob).match(file.slice(dir.length + 1).replaceAll(sep, '/')),
    )
  );
}

/** The dev server's watcher: writes anew the styles that were made from one of `changed`. */
export async function refreshStyles(root: string, changed: readonly string[]): Promise<void> {
  if (served.size === 0) return;
  const config = findPostcssConfig(root);
  const all = config !== undefined && changed.includes(config);
  if (all) forgetPostcssConfig(root);
  const stale = [...served].filter(
    ([, entry]) => all || changed.some((file) => madeFrom(entry, file)),
  );
  try {
    await Promise.all(stale.map(([target, entry]) => write(target, entry)));
  } catch (error) {
    // Half-written source: the page keeps the CSS it has until the next change
    log.error(String(error));
  }
}
