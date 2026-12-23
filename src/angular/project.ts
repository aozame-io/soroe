/**
 * What an Angular workspace says about how its application is built (`angular.json`), as far as a
 * catalog needs it: the global styles, whether zone.js is loaded, the asset folders and the Sass
 * include paths. Storybook takes the same from the workspace (`browserTarget`), so that components
 * look in the catalog as they do in the application.
 */
// oxlint-disable node/no-sync -- バンドラーのプラグインの setup（同期）からも読む
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import type { StaticDirEntry } from '../config/staticDirs';
import { isRecord, stringArray, stringOr } from '../guards';

export type AngularProject = {
  /** Global stylesheets, as absolute paths (entries with `inject: false` are left out). */
  styles: string[];
  /** `polyfills` lists zone.js: the application runs with it. */
  zone: boolean;
  /** Asset folders, as `staticDirs` entries. */
  assets: StaticDirEntry[];
  /** `stylePreprocessorOptions.includePaths`, as absolute paths. */
  includePaths: string[];
};

const NONE: AngularProject = { styles: [], zone: false, assets: [], includePaths: [] };

const list = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];

/** The build options of `name`, or of the first application of the workspace. */
function buildOptions(
  workspace: unknown,
  name: string | undefined,
): [Record<string, unknown>, string] {
  const projects =
    isRecord(workspace) && isRecord(workspace['projects']) ? workspace['projects'] : {};
  const all = Object.entries(projects).filter((e): e is [string, Record<string, unknown>] =>
    isRecord(e[1]),
  );
  const [, project] =
    all.find(([key]) => key === name) ??
    all.find(([, p]) => p['projectType'] === 'application') ??
    all[0] ??
    [];
  const targets = isRecord(project?.['architect']) ? project['architect'] : project?.['targets'];
  const build = isRecord(targets) ? targets['build'] : undefined;
  const options = isRecord(build) && isRecord(build['options']) ? build['options'] : {};
  return [options, stringOr(project?.['sourceRoot'], 'src')];
}

const isDir = (path: string): boolean => existsSync(path) && statSync(path).isDirectory();

function assetDirs(assets: unknown, root: string, sourceRoot: string): StaticDirEntry[] {
  return list(assets).flatMap((asset): StaticDirEntry[] => {
    if (typeof asset === 'string') {
      // `src/assets` is served as `/assets`: its path below the source root
      if (!isDir(join(root, asset))) return [];
      const below = relative(join(root, sourceRoot), join(root, asset));
      return [{ from: asset, to: below.startsWith('..') ? '/' : `/${below}` }];
    }
    if (!isRecord(asset) || typeof asset['input'] !== 'string') return [];
    if (!isDir(join(root, asset['input']))) return [];
    return [{ from: asset['input'], to: stringOr(asset['output'], '/') }];
  });
}

/**
 * The settings of the Angular project at `root`. `name` picks a project of the workspace
 * (`framework.options.project`); without it the first application is taken. A folder without
 * `angular.json` has none.
 */
export function angularProject(root: string, name?: string): AngularProject {
  const file = join(root, 'angular.json');
  if (!existsSync(file)) return NONE;
  let workspace: unknown;
  try {
    workspace = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return NONE;
  }
  const [options, sourceRoot] = buildOptions(workspace, name);
  const preprocessor = options['stylePreprocessorOptions'];
  return {
    styles: list(options['styles']).flatMap((style): string[] => {
      if (typeof style === 'string') return [join(root, style)];
      return isRecord(style) && typeof style['input'] === 'string' && style['inject'] !== false
        ? [join(root, style['input'])]
        : [];
    }),
    zone: list(options['polyfills']).some((p) => typeof p === 'string' && /^zone\.js\b/u.test(p)),
    assets: assetDirs(options['assets'], root, sourceRoot),
    includePaths: (
      (isRecord(preprocessor) ? stringArray(preprocessor['includePaths']) : undefined) ?? []
    ).map((p) => join(root, p)),
  };
}
