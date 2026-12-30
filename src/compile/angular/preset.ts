/**
 * The Angular renderer's preset: brings the workspace's settings (`angular.json`) into the catalog.
 * The config loader adds it for a project whose renderer is `angular`, with the project's root.
 */
import { join } from 'node:path';

import type { StaticDirEntry } from '../../server/config/staticDirs';
import { angularProject } from './project';

type Options = { root?: unknown; project?: unknown };

const projectOf = ({ root, project }: Options): ReturnType<typeof angularProject> =>
  angularProject(
    typeof root === 'string' ? root : process.cwd(),
    typeof project === 'string' ? project : undefined,
  );

/** The project's own zone.js, if it is installed. */
function zoneModule({ root }: Options): string[] {
  try {
    // oxlint-disable-next-line node/no-sync -- 設定を読むときに 1 回だけ
    return [Bun.resolveSync('zone.js', typeof root === 'string' ? root : process.cwd())];
  } catch {
    return [];
  }
}

/**
 * zone.js (when the application loads it), its polyfills and the global styles, loaded with the preview: one
 * generated module that imports them (a stylesheet has nothing to export as annotations).
 */
export async function previewAnnotations(entries: string[], options: Options): Promise<string[]> {
  const { zone, polyfills, styles } = projectOf(options);
  // In a package without side effects (`sideEffects: false`), Bun drops a file that nothing uses.
  // The polyfills are entries of the application, which run whatever that says
  const lines = [
    ...(zone ? zoneModule(options) : []).map((path) => `import ${JSON.stringify(path)};`),
    ...polyfills.map(
      (path, i) => `import * as p${i} from ${JSON.stringify(path)};\nObject(p${i});`,
    ),
    ...styles.map((path) => `import ${JSON.stringify(path)};`),
  ];
  if (lines.length === 0) return entries;
  const root = typeof options.root === 'string' ? options.root : process.cwd();
  const file = join(root, 'node_modules', '.cache', 'soroe', 'angular-project.js');
  const code = `${lines.join('\n')}\nexport {};\n`;
  const before = await Bun.file(file)
    .text()
    .catch(() => '');
  if (before !== code) await Bun.write(file, code);
  return [file, ...entries];
}

const from = (e: StaticDirEntry): string =>
  (typeof e === 'string' ? e : e.from).replace(/^\.\//u, '');

/** The workspace's asset folders, unless the config already serves them. */
export function staticDirs(entries: StaticDirEntry[], options: Options): StaticDirEntry[] {
  const known = new Set(entries.map((e) => from(e)));
  return [...entries, ...projectOf(options).assets.filter((a) => !known.has(from(a)))];
}
