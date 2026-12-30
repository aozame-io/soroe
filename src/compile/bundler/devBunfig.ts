/**
 * The bunfig `soroe dev` starts Bun's dev server with.
 *
 * Bun's dev server takes bundler plugins only from bunfig (`[serve.static] plugins`), read once
 * when the process starts. `soroe dev` therefore runs itself again with a generated bunfig:
 * the project's own bunfig plus soroe's dev plugins (module mocks first, so they see imports
 * before other resolvers; CSS Modules, Sass and PostCSS, see styles/plugin.ts;
 * hot story updates last, see storyHot.ts). The settings the plugins need
 * travel in environment variables.
 */
import { isAbsolute, resolve } from 'node:path';

import { fieldsOf, listOf } from '../../shared/model/lists';
import { Path } from '../../shared/model/names';
import { readJson } from '../../shared/model/read';
import { ownPath } from '../../shared/ownPaths';

/** Set on the dev server process started with the generated bunfig: the story globs for storyHot.ts. */
export const STORIES_ENV = 'SOROE_STORIES';

/** Set with {@link STORIES_ENV} when the config is not in the default folder (`--config-dir`). */
export const CONFIG_ENV = 'SOROE_CONFIG_DIR';

/** Where the dev server's Vite plugin finds the project: `{ root, configDir }` (vite/servePlugin.ts). */
export const VITE_ENV = 'SOROE_VITE';

const ViteSettings = fieldsOf({ root: Path, configDir: Path });

/** What {@link VITE_ENV} says. The type is written out, as it is public and must not name Valibot. */
export const viteSettings = (
  json: string | undefined,
): {
  root?: string | undefined;
  configDir?: string | undefined;
} => readJson(ViteSettings, json ?? '') ?? {};

const Stories = fieldsOf({ root: Path, globs: listOf(Path) });

export function encodeStories(root: string, globs: string[]): string {
  return JSON.stringify({ root, globs });
}

export function decodeStories(json: string | undefined): { root: string; globs: string[] } {
  const { root = process.cwd(), globs = [] } = readJson(Stories, json ?? '') ?? {};
  return { root, globs };
}

const QUOTED = /"(?<dq>(?:[^"\\]|\\.)*)"|'(?<sq>[^']*)'/gu;
const SECTION = /^\[serve\.static\][^\S\n]*$/mu;
const PLUGINS = /^plugins\s*=\s*\[(?<list>[^\]]*)\]/mu;

/**
 * A plugin of the project's bunfig, as the generated bunfig (in the cache folder) must name it.
 * Bun resolves them from the folder of the bunfig, so each is resolved from the project first.
 */
function fromProject(spec: string, root: string): string {
  if (isAbsolute(spec)) return spec;
  if (spec.startsWith('./') || spec.startsWith('../')) return resolve(root, spec);
  try {
    // oxlint-disable-next-line node/no-sync -- 起動の前に 1 回だけ
    return Bun.resolveSync(spec, root);
  } catch {
    return spec;
  }
}

/** What a Vite config adds: loaders of components, `define` and the source of JSX. */
export type ViteServe = {
  plugins: readonly string[];
  define: Record<string, string>;
  jsxImportSource: string | undefined;
};

const defineLine = (define: Record<string, string>): string =>
  `define = { ${Object.entries(define)
    .map(([key, code]) => `${JSON.stringify(key)} = ${JSON.stringify(code)}`)
    .join(', ')} }`;

/** A top-level `jsx = ...` (before any table) in the project's bunfig. */
const TOP_JSX = /^jsx\s*=/mu;

/**
 * bunfig for the dev server: the project's bunfig (`userBunfig`, may be empty) with our plugins
 * around the project's own ones, which keep working (Tailwind, `.vue`, ...). With
 * `automaticJsx` (React), JSX uses the automatic runtime even where tsconfig says `"jsx": "react"`,
 * as with Storybook's React builders; the import source still comes from tsconfig or a pragma.
 */
export function serveBunfig(
  userBunfig: string,
  root: string,
  mocks: boolean,
  automaticJsx = false,
  vite?: ViteServe,
): string {
  const ownPlugins = (section: string): string[] => {
    const list = PLUGINS.exec(section)?.groups?.['list'] ?? '';
    return [...list.matchAll(QUOTED)].map((m) =>
      fromProject(m.groups?.['dq'] ?? m.groups?.['sq'] ?? '', root),
    );
  };
  const start = SECTION.exec(userBunfig);
  const before = start === null ? userBunfig : userBunfig.slice(0, start.index);
  const rest = start === null ? '' : userBunfig.slice(start.index + start[0].length);
  // The section runs up to the next table header.
  const next = /^\[/mu.exec(rest);
  const body = next === null ? rest : rest.slice(0, next.index);
  const after = next === null ? '' : rest.slice(next.index);
  const plugins = [
    ...(mocks ? [ownPath('#internal/compile/mocking/servePlugin')] : []),
    ...ownPlugins(body),
    ...(vite === undefined ? [] : [...vite.plugins, ownPath('#internal/compile/vite/servePlugin')]),
    ownPath('#internal/compile/plugins/uncompiled'),
    ownPath('#internal/server/build/mdxImportServePlugin'),
    ownPath('#internal/compile/styles/plugin'),
    ownPath('#internal/server/build/axeFilePlugin'),
    ownPath('#internal/compile/indexer/storyHotPlugin'),
  ];
  const line = `plugins = [${plugins.map((p) => JSON.stringify(p)).join(', ')}]`;
  const kept = body.replace(PLUGINS, '').trim();
  const define = vite === undefined || /^define\s*=/mu.test(kept) ? [] : [defineLine(vite.define)];
  const section = ['[serve.static]', line, ...define, ...(kept === '' ? [] : [kept])].join('\n');
  const source = vite?.jsxImportSource;
  const jsx =
    (automaticJsx || source !== undefined) && !TOP_JSX.test(before)
      ? [
          'jsx = "react-jsx"',
          ...(source === undefined ? [] : [`jsxImportSource = ${JSON.stringify(source)}`]),
        ].join('\n')
      : '';
  return `${[jsx, before.trimEnd(), section, after.trimEnd()].filter((s) => s !== '').join('\n\n')}\n`;
}
