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
import { readJson } from '../model/read';
import { Workspace, type BuildOptions } from './workspaceModel';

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

/** The build options of `name`, or of the first application of the workspace. */
function buildOptions(
  { projects = {} }: Workspace,
  name: string | undefined,
): { options: BuildOptions; sourceRoot: string } {
  const all = Object.entries(projects);
  const [, project] =
    all.find(([key]) => key === name) ??
    all.find(([, p]) => p.projectType === 'application') ??
    all[0] ??
    [];
  const targets = project?.architect ?? project?.targets;
  return { options: targets?.build?.options ?? {}, sourceRoot: project?.sourceRoot ?? 'src' };
}

const isDir = (path: string): boolean => existsSync(path) && statSync(path).isDirectory();

function assetDirs(
  assets: NonNullable<BuildOptions['assets']>,
  root: string,
  sourceRoot: string,
): StaticDirEntry[] {
  return assets.flatMap((asset): StaticDirEntry[] => {
    if (typeof asset === 'string') {
      // `src/assets` is served as `/assets`: its path below the source root
      if (!isDir(join(root, asset))) return [];
      const below = relative(join(root, sourceRoot), join(root, asset));
      return [{ from: asset, to: below.startsWith('..') ? '/' : `/${below}` }];
    }
    const { input, output = '/' } = asset;
    return input !== undefined && isDir(join(root, input)) ? [{ from: input, to: output }] : [];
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
  const workspace = readJson(Workspace, readFileSync(file, 'utf8'));
  if (workspace === undefined) return NONE;
  const { options, sourceRoot } = buildOptions(workspace, name);
  const { styles = [], polyfills = [], assets = [], stylePreprocessorOptions } = options;
  return {
    styles: styles.flatMap((style): string[] => {
      if (typeof style === 'string') return [join(root, style)];
      return style.input !== undefined && style.inject !== false ? [join(root, style.input)] : [];
    }),
    zone: polyfills.some((p) => /^zone\.js\b/u.test(p)),
    assets: assetDirs(assets, root, sourceRoot),
    includePaths: (stylePreprocessorOptions?.includePaths ?? []).map((p) => join(root, p)),
  };
}
