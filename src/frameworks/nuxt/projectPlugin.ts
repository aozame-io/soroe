/**
 * The bundler plugin for a project that has Nuxt installed: modules go through the same steps as
 * in Nuxt's own build (./transform.ts), with the imports, components and aliases that the
 * project's Nuxt reports (./project.ts), and run on Nuxt's own app code. Only what would leave the
 * catalog is replaced: requests, navigation and cookies.
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインの onResolve は同期で答える
import { readFileSync } from 'node:fs';
import { isAbsolute, join, sep } from 'node:path';

import type { PluginBuilder } from 'bun';

import { isOwnFile, packageEntry, setupSingleCopy } from '../../bundler/singleCopy';
import { isRecord } from '../../guards';
import { hotStory } from '../../indexer/storyHot';
import { ownPath } from '../../ownPaths';
import { fullBuild, setupVue } from '../../plugins/vue';
import { setSassOptions } from '../../styles/sass';
import { currentProject, nuxtProject, type NuxtManifest } from './project';
import { componentImport, transformOf } from './transform';
import { NITRO_ALIASES } from './viteParts';

const COMPONENTS_NAMESPACE = 'soroe-nuxt-components';
const EXTENSIONS = ['', '.mjs', '.js', '.ts', '.vue', '/index.vue'];

/** True for the source of the project and its layers, which Nuxt auto-imports into. */
export function isAppFile({ layers }: Pick<NuxtManifest, 'layers'>, path: string): boolean {
  return layers.some((dir) => {
    const inside = path.startsWith(dir + sep) ? path.slice(dir.length) : undefined;
    return inside?.includes(`${sep}node_modules${sep}`) === false;
  });
}

/** Nuxt itself, its generated modules, and the browser half of Nuxt modules (`dist/runtime`). */
export function isRuntimeFile(
  { buildDir, nuxtDir }: Pick<NuxtManifest, 'buildDir' | 'nuxtDir'>,
  path: string,
): boolean {
  return (
    path.startsWith(buildDir + sep) || path.startsWith(nuxtDir + sep) || path.includes('/runtime/')
  );
}

/**
 * Functions of Nuxt that a story must not run for real, by the file that defines them:
 * `navigateTo` would leave the page, and cookies would stay for the next story.
 */
const REPLACED: Record<string, { name: string; mock: string }> = {
  'app/composables/router.js': {
    name: 'navigateTo',
    mock: '#internal/frameworks/nuxt/mocks/route',
  },
  'app/composables/cookie.js': {
    name: 'useCookie',
    mock: '#internal/frameworks/nuxt/mocks/cookie',
  },
};

/** Renames the definition out of the way and imports the mock under the name. */
export function replaceFunction(code: string, name: string, from: string): string {
  const definition = new RegExp(`\\b(?<kind>function|const)\\s+${name}\\b`, 'u');
  if (!definition.test(code))
    throw new Error(`nuxt: this version of Nuxt has no ${name}() to mock`);
  const renamed = code.replace(definition, `$<kind> __nuxt_${name}`);
  // Nuxt 3 writes `export const x`, Nuxt 4 an export list at the end
  const exported = new RegExp(`\\bexport\\s+(?=(?:function|const)\\s+__nuxt_${name}\\b)`, 'u');
  const again = exported.test(renamed) ? `\nexport { ${name} };` : '';
  return `import { ${name} } from ${JSON.stringify(from)};\n${renamed.replace(exported, '')}${again}`;
}

type Aliases = {
  filter: RegExp;
  /** The file an aliased specifier names; undefined for any other specifier. */
  resolve: (spec: string) => string | undefined;
};

function aliasesOf(manifest: NuxtManifest): Aliases {
  const { alias, root } = manifest;
  // The browser stands in for the server, as in Nuxt's client build
  const nitro = join(manifest.buildDir, 'nitro.client.mjs');
  const entries: Record<string, string> = {
    ...alias,
    ...Object.fromEntries(NITRO_ALIASES.map((name) => [name, nitro])),
  };
  const keys = Object.keys(entries).toSorted((a, b) => b.length - a.length);
  const filter = new RegExp(`^(?:${keys.map((k) => RegExp.escape(k)).join('|')})(?:/|$)`, 'u');
  const find = (spec: string): string | undefined => {
    const key = keys.find((k) => spec === k || spec.startsWith(`${k}/`));
    if (key === undefined) return undefined;
    const target = `${entries[key] ?? ''}${spec.slice(key.length)}`.replaceAll(/\/{2,}/gu, '/');
    if (!isAbsolute(target))
      return packageEntry(target, root) ?? packageEntry(target, manifest.nuxtDir);
    // oxlint-disable-next-line no-restricted-syntax -- the first file that resolves wins, and the next is tried only when it throws
    for (const extension of EXTENSIONS) {
      try {
        return Bun.resolveSync(target + extension, root);
      } catch {
        // the next one
      }
    }
    throw new Error(`nuxt: cannot find ${spec} (${target})`);
  };
  return { filter, resolve: find };
}

/**
 * Writes the files that aliases (and `vue`) stand for into the imports. The resolvers below would
 * find them too, but Bun's dev server sends a module that a plugin resolved again with every hot
 * update of its importer, and a page that receives Nuxt or Vue again reloads instead of updating.
 */
export function directImports(code: string, resolve: (spec: string) => string | undefined): string {
  return code.replaceAll(
    /(?<head>\bfrom\s*|\bimport\s*\(?\s*)(?<quote>["'])(?<spec>[^"'\n]+)\k<quote>/gu,
    (whole: string, head: string, _quote: string, spec: string) => {
      const file = resolve(spec);
      return file === undefined ? whole : head + JSON.stringify(file);
    },
  );
}

/** Nuxt's own dependencies, for generated modules and auto-imports in projects that do not list them. */
function setupNuxtDependencies(build: PluginBuilder, manifest: NuxtManifest): void {
  const { nuxtDir, root } = manifest;
  const pkg: unknown = JSON.parse(readFileSync(join(nuxtDir, 'package.json'), 'utf8'));
  const dependencies = isRecord(pkg) && isRecord(pkg['dependencies']) ? pkg['dependencies'] : {};
  const names = Object.keys(dependencies).filter((name) => name !== 'vue');
  const filter = new RegExp(`^(?:${names.map((n) => RegExp.escape(n)).join('|')})(?:/|$)`, 'u');
  build.onResolve({ filter }, ({ path, importer }) => {
    const ours = isOwnFile(importer);
    if (!ours && !isAppFile(manifest, importer) && !importer.startsWith(manifest.buildDir + sep))
      return undefined;
    // The project's own copy wins, and Bun finds that one by itself
    const own = packageEntry(path, root);
    if (own !== undefined) return ours ? { path: own } : undefined;
    const found = packageEntry(path, nuxtDir);
    return found === undefined ? undefined : { path: found };
  });
}

export function setupProject(build: PluginBuilder, root: string): void {
  const start = nuxtProject(root);
  setSassOptions(root, start.sass);
  const aliases = aliasesOf(start);
  const vue = fullBuild(root, start.nuxtDir);
  const direct = (code: string): string =>
    directImports(code, (spec) => (spec === 'vue' ? vue : aliases.resolve(spec)));
  setupVue(build, undefined, async (code, path) => {
    const { app } = await transformOf(await currentProject(root));
    return direct(await app(code, path));
  });
  setupSingleCopy(build);
  build.onResolve({ filter: aliases.filter }, ({ path }) => {
    const file = aliases.resolve(path);
    return file === undefined ? undefined : { path: file };
  });
  setupNuxtDependencies(build, start);

  build.onResolve({ filter: /^#components$/u }, () => ({
    path: 'components',
    namespace: COMPONENTS_NAMESPACE,
  }));
  build.onLoad({ filter: /.*/u, namespace: COMPONENTS_NAMESPACE }, async () => {
    const { components } = await transformOf(await currentProject(root));
    const lines = [...components.values()].flatMap((c) => [
      componentImport(c.name, c),
      `export { ${c.name}, ${c.name} as Lazy${c.name} };`,
    ]);
    return { contents: lines.join('\n'), loader: 'js' };
  });

  build.onLoad({ filter: /\.[cm]?[jt]sx?$/u }, async ({ path }) => {
    if (isOwnFile(path)) return undefined;
    const isApp = isAppFile(start, path) && !path.startsWith(start.buildDir + sep);
    if (!isApp && !isRuntimeFile(start, path)) return undefined;
    const manifest = await currentProject(root);
    const original = await Bun.file(path).text();
    const { app, runtime } = await transformOf(manifest);
    let code = direct(await (isApp ? app : runtime)(original, path));
    const replaced = REPLACED[path.slice(start.nuxtDir.length + '/dist/'.length)];
    if (replaced !== undefined && path.startsWith(start.nuxtDir))
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 上の表の値はどれも #internal/ で始まる
      code = replaceFunction(code, replaced.name, ownPath(replaced.mock as `#internal/${string}`));
    const jsx = path.endsWith('x') ? 'x' : '';
    // Story files are loaded here, not by the dev server's story plugin (it comes after this one)
    return {
      contents: isApp ? hotStory(code, path, original) : code,
      loader: /\.[cm]?js/u.test(path) ? (`js${jsx}` as const) : (`ts${jsx}` as const),
    };
  });
}
