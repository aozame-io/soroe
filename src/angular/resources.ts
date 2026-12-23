/**
 * The files a component names with `templateUrl`, `styleUrl` and `styleUrls`, as text. Styles are
 * compiled like any stylesheet of the project (Sass, Less, Stylus, the PostCSS config).
 *
 * On the dev server each file becomes a JS module in the OS temp dir that the component imports
 * (as styles/dev.ts does for stylesheets): Bun does not watch what a plugin read, so when the file
 * or a Sass partial it uses changes, that module is written anew and Bun pushes the update.
 */
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';

import { log } from '../log';
import { compileStyle, type Style } from '../styles/compile';
import { inlineAssets } from '../styles/dev';
import { PREPROCESSED } from '../styles/languages';
import { hasStyleSteps } from '../styles/postcssConfig';

export type ResourceKind = 'template' | 'style';
type Made = Pick<Style, 'files' | 'dirs'> & { text: string };

/** The text of a template, or the CSS of a style file (with the files it was made from). */
export async function resourceText(kind: ResourceKind, file: string, root: string): Promise<Made> {
  if (kind === 'template') return { text: await Bun.file(file).text(), files: [], dirs: [] };
  const plain = !PREPROCESSED.test(file) && !hasStyleSteps(root);
  const style: Style = plain
    ? { css: await Bun.file(file).text(), files: [], dirs: [] }
    : await compileStyle(file, root);
  // Angular puts the CSS in a <style> of the page: relative urls would be looked up from the page
  const text = style.css.includes('url(')
    ? await inlineAssets(style.css, dirname(file))
    : style.css;
  return { text, files: style.files, dirs: style.dirs };
}

/** The module a resource is to the bundler. */
export const resourceModule = (text: string): string => `export default ${JSON.stringify(text)};\n`;

type Entry = { kind: ResourceKind; file: string; root: string; made: Made };
/** Resources served so far, by the generated module that holds their text. */
const served = new Map<string, Entry>();

async function write(target: string, entry: Omit<Entry, 'made'>): Promise<void> {
  const made = await resourceText(entry.kind, entry.file, entry.root);
  served.set(target, { ...entry, made });
  const code = resourceModule(made.text);
  const prev = await Bun.file(target)
    .text()
    .catch(() => '');
  if (prev !== code) await Bun.write(target, code);
}

/** Dev server: the path of the module that holds the resource's text, written before it is imported. */
export async function serveResource(
  kind: ResourceKind,
  file: string,
  root: string,
): Promise<string> {
  const target = join(
    tmpdir(),
    'soroe-angular',
    Bun.hash(root).toString(36),
    `${Bun.hash(`${kind}:${file}`).toString(36)}.js`,
  );
  await write(target, { kind, file, root });
  return target;
}

function madeFrom({ file, made }: Entry, changed: string): boolean {
  return (
    changed === file ||
    made.files.includes(changed) ||
    made.dirs.some(
      ({ dir, glob }) =>
        changed.startsWith(dir + sep) &&
        new Bun.Glob(glob).match(changed.slice(dir.length + 1).replaceAll(sep, '/')),
    )
  );
}

/** The dev server's watcher: writes anew the resources that were made from one of `changed`. */
export async function refreshResources(root: string, changed: readonly string[]): Promise<void> {
  const stale = [...served].filter(
    ([, entry]) => entry.root === root && changed.some((file) => madeFrom(entry, file)),
  );
  try {
    await Promise.all(stale.map(([target, entry]) => write(target, entry)));
  } catch (error) {
    // Half-written source: the page keeps what it has until the next change
    log.error(String(error));
  }
}
