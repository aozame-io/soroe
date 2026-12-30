/** Vite's import queries: `?raw`, `?url`, `?inline`, `?worker` and `?sharedworker`. */
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { isRecord, stringArray } from '../../shared/guards';
import { ownPath } from '../../shared/ownPaths';
import { BuildError } from '../bundler/buildError';
import { STORIES_ENV } from '../bundler/devBunfig';
import { compileStyle } from '../styles/compile';
import { inlineAssets } from '../styles/dev';
import { STYLESHEET } from '../styles/languages';
import { scriptType } from './container';
import type { ViteProject } from './types';

/** The catalog a module is made for. */
export type Catalog = { root: string; configDir?: string | undefined };

const text = (value: string): string => `export default ${JSON.stringify(value)};`;
const blobUrl = (code: string, type: string): string =>
  `URL.createObjectURL(new Blob([${JSON.stringify(code)}], { type: ${JSON.stringify(type)} }))`;

const SCRIPT = ownPath('#internal/compile/vite/workerBuild');

type Bundle = { code: string; inputs: string[]; stamp: string };
/** Bundled workers: on the dev server, each update of an importer asks for them again. */
const workers = new Map<string, Bundle>();

/** Changes when one of `files` does. */
async function stampOf(files: readonly string[]): Promise<string> {
  const stats = await Promise.all(
    files.map((file) =>
      Bun.file(file)
        .stat()
        .then((s) => `${String(s.mtimeMs)}:${String(s.size)}`)
        .catch(() => 'gone'),
    ),
  );
  return stats.join(' ');
}

async function bundleWorker(file: string, project: ViteProject, catalog: Catalog): Promise<string> {
  const { root, configDir } = catalog;
  const input = JSON.stringify({ file, root, configDir, mode: project.mode });
  const known = workers.get(input);
  const stamp = known === undefined ? '' : await stampOf(known.inputs);
  if (known?.stamp === stamp) return known.code;
  const child = Bun.spawn([process.execPath, SCRIPT, input], {
    cwd: root,
    // The dev server's own settings are not for this process
    env: { ...process.env, [STORIES_ENV]: undefined },
    stdout: 'ignore',
    stderr: 'pipe',
    serialization: 'json',
    ipc: (message: unknown) => {
      const { code, inputs } = isRecord(message) ? message : {};
      if (typeof code === 'string')
        workers.set(input, { code, inputs: stringArray(inputs) ?? [], stamp: '' });
    },
  });
  const [errors, exit] = await Promise.all([new Response(child.stderr).text(), child.exited]);
  const bundle = workers.get(input);
  if (exit !== 0 || bundle === undefined)
    throw new BuildError([`cannot bundle the worker ${file}\n${errors}`]);
  bundle.stamp = await stampOf(bundle.inputs);
  return bundle.code;
}

async function plainCss(file: string, root: string): Promise<string> {
  const { css } = await compileStyle(file, root);
  return inlineAssets(css, dirname(file));
}

/** Generated modules of the dev server that hold a file's text, by the file. */
const texts = new Map<string, { target: string; read: () => Promise<string> }[]>();

/**
 * A file as text. On the dev server the text is in a module of its own, in the OS temp dir as those
 * of stylesheets (src/compile/styles/dev.ts), so that an edit of the file shows.
 */
async function textModule(
  file: string,
  dev: boolean,
  read: () => Promise<string>,
): Promise<string> {
  if (!dev) return text(await read());
  const name = `${Bun.hash(`${file}\0${String(read)}`).toString(36)}.js`;
  const target = join(tmpdir(), 'soroe-vite', name);
  await Bun.write(target, text(await read()));
  const known = texts.get(file) ?? [];
  if (!known.some((t) => t.target === target)) texts.set(file, [...known, { target, read }]);
  return `export { default } from ${JSON.stringify(target)};`;
}

/** The dev server's watcher: writes the texts of `changed` files anew. */
export async function refreshTexts(changed: readonly string[]): Promise<void> {
  const stale = changed.flatMap((file) => texts.get(file) ?? []);
  await Promise.all(
    stale.map(async ({ target, read }) => Bun.write(target, text(await read().catch(() => '')))),
  );
}

/** The module of `file` with `query`; undefined for a query that is none of Vite's. */
export async function queryModule(
  file: string,
  query: string,
  project: ViteProject,
  catalog: Catalog,
  dev: boolean,
): Promise<string | undefined> {
  const has = new URLSearchParams(query);
  if (has.has('raw')) return textModule(file, dev, () => Bun.file(file).text());
  if (has.has('worker') || has.has('sharedworker')) {
    const url = blobUrl(await bundleWorker(file, project, catalog), 'text/javascript');
    if (has.has('url')) return `export default ${url};`;
    const kind = has.has('worker') ? 'Worker' : 'SharedWorker';
    // One URL for all: that is what tells shared workers apart
    return `const url = ${url};\nexport default function ${kind}Wrapper(options) { return new ${kind}(url, options); }`;
  }
  if (STYLESHEET.test(file) && (has.has('inline') || has.has('url'))) {
    const read = (): Promise<string> => plainCss(file, catalog.root);
    return has.has('url')
      ? `export default ${blobUrl(await read(), 'text/css')};`
      : textModule(file, dev, read);
  }
  if (has.has('inline')) {
    const data = Buffer.from(await Bun.file(file).arrayBuffer()).toString('base64');
    return text(`data:${Bun.file(file).type.replaceAll(/\s/gu, '')};base64,${data}`);
  }
  if (has.has('url') || has.has('no-inline')) {
    if (scriptType(file) !== undefined)
      return `export default ${blobUrl(await Bun.file(file).text(), 'text/javascript')};`;
    return `import url from ${JSON.stringify(file)} with { type: 'file' };\nexport default url;`;
  }
  return undefined;
}
