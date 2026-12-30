/**
 * What an Angular workspace says about how its application is built (`angular.json`), as far as a
 * catalog needs it: the global styles, whether zone.js is loaded, the asset folders and the Sass
 * include paths. Storybook takes the same from the workspace (`browserTarget`), so that components
 * look in the catalog as they do in the application.
 */
// oxlint-disable node/no-sync -- バンドラーのプラグインの setup（同期）からも読む
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import type { StaticDirEntry } from '../../server/config/staticDirs';
import { read, readJson } from '../../shared/model/read';
import { packageFile } from '../bundler/packageJson';
import { packageDir } from '../bundler/singleCopy';
import { Tsconfig, Versioned, Workspace, type BuildOptions, type Targets } from './workspaceModel';

export type AngularProject = {
  /** Global stylesheets, as absolute paths (entries with `inject: false` are left out). */
  styles: string[];
  /** `polyfills` lists zone.js: the application runs with it. */
  zone: boolean;
  /** Files of the project that `polyfills` lists, as absolute paths. */
  polyfills: string[];
  /** Asset folders, as `staticDirs` entries. */
  assets: StaticDirEntry[];
  /** `stylePreprocessorOptions.includePaths`, as absolute paths. */
  includePaths: string[];
};

const NONE: AngularProject = {
  styles: [],
  zone: false,
  polyfills: [],
  assets: [],
  includePaths: [],
};

type Found = { options: BuildOptions; sourceRoot: string };
type Projects = NonNullable<Workspace['projects']>;

const targetsOf = (project: Projects[string] | undefined): Targets =>
  project?.architect ?? project?.targets ?? {};

/** The options of the target that starts or builds the project's Storybook. */
const storybookOptions = (targets: Targets): BuildOptions | undefined =>
  Object.values(targets).find((t) => t.builder?.startsWith('@storybook/angular') === true)?.options;

/** Storybook loads zone.js by itself, unless it is told not to; from Angular 21 it is the other way round. */
function storybookZone(options: BuildOptions, root: string): boolean {
  if (options.experimentalZoneless !== undefined) return !options.experimentalZoneless;
  const core = packageDir('@angular/core', root);
  const { version = '' } = (core === undefined ? undefined : packageFile(Versioned, core)) ?? {};
  return Number.parseInt(version, 10) < 21;
}

/**
 * The build options of `name`. Without a name, of the project that has a Storybook, else of the
 * first application of the workspace. A Storybook takes the options of the build it names
 * (`browserTarget`), and its own `styles` and `assets` stand in their place.
 */
function buildOptions(
  { projects = {} }: Workspace,
  name: string | undefined,
  root: string,
): Found & { zone: boolean } {
  const all = Object.entries(projects);
  const [, project] =
    all.find(([key]) => key === name) ??
    all.find(([, p]) => storybookOptions(targetsOf(p)) !== undefined) ??
    all.find(([, p]) => p.projectType === 'application') ??
    all[0] ??
    [];
  const targets = targetsOf(project);
  const storybook = storybookOptions(targets);
  if (storybook === undefined)
    return {
      options: targets['build']?.options ?? {},
      sourceRoot: project?.sourceRoot ?? 'src',
      zone: false,
    };
  const [target = '', build = 'build'] = (storybook.browserTarget ?? '').split(':');
  const built = projects[target] ?? project;
  return {
    options: { ...targetsOf(built)[build]?.options, ...storybook },
    sourceRoot: built?.sourceRoot ?? 'src',
    zone: storybookZone(storybook, root),
  };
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
 * (`framework.options.project`); without it the one with a Storybook is taken, or the first
 * application. A folder without `angular.json` has none.
 */
export function angularProject(root: string, name?: string): AngularProject {
  const file = join(root, 'angular.json');
  if (!existsSync(file)) return NONE;
  const workspace = readJson(Workspace, readFileSync(file, 'utf8'));
  if (workspace === undefined) return NONE;
  const { options, sourceRoot, zone } = buildOptions(workspace, name, root);
  const { styles = [], polyfills = [], assets = [], stylePreprocessorOptions } = options;
  return {
    styles: styles.flatMap((style): string[] => {
      if (typeof style === 'string') return [join(root, style)];
      return style.input !== undefined && style.inject !== false ? [join(root, style.input)] : [];
    }),
    zone: zone || polyfills.some((p) => /^zone\.js\b/u.test(p)),
    polyfills: polyfills.map((p) => join(root, p)).filter((p) => existsSync(p)),
    assets: assetDirs(assets, root, sourceRoot),
    includePaths: (stylePreprocessorOptions?.includePaths ?? []).map((p) => join(root, p)),
  };
}

/** `extends` of the tsconfig in `folder`: a file, with or without its ending, or one of a package. */
function extended(spec: string, folder: string): string | undefined {
  const file = spec.endsWith('.json') ? spec : `${spec}.json`;
  if (spec.startsWith('.') || spec.startsWith('/')) return resolve(folder, file);
  try {
    return Bun.resolveSync(spec, folder);
  } catch {
    return undefined;
  }
}

function tsconfigText(file: string): unknown {
  try {
    return Bun.JSONC.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

function metadataSetting(file: string, seen = new Set<string>()): boolean | undefined {
  if (seen.has(file) || !existsSync(file)) return undefined;
  seen.add(file);
  const config = read(Tsconfig, tsconfigText(file));
  const own = config?.compilerOptions?.emitDecoratorMetadata;
  if (own !== undefined) return own;
  // of several, the last one wins
  return (config?.extends ?? [])
    .toReversed()
    .map((spec) => extended(spec, dirname(file)))
    .map((base) => (base === undefined ? undefined : metadataSetting(base, seen)))
    .find((found) => found !== undefined);
}

/** Whether the project's tsconfig sets `emitDecoratorMetadata`. Workspaces have `tsconfig.base.json`. */
export const emitsMetadata = (root: string): boolean =>
  ['tsconfig.json', 'tsconfig.base.json'].some(
    (name) => metadataSetting(join(root, name)) === true,
  );
