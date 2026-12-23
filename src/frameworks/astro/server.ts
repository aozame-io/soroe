/**
 * Server side of Astro support: compiles `.astro` with `@astrojs/compiler`, renders it with
 * Astro's Container API, and answers the preview's render requests (dev) or prerenders each
 * story's initial args (static build). `astro` and `@astrojs/compiler` load only when the
 * project lists the Astro plugin in bunfig.toml.
 */
import { dirname, join, resolve, sep } from 'node:path';

import type { experimental_AstroContainer } from 'astro/container';
import type { loadRenderers as LoadRenderersFn } from 'astro/virtual-modules/container.js';

import type { ResolvedConfig } from '../../config/config';
import { isRecord } from '../../guards';
import { isVirtual } from '../../indexer/customIndexer';
import { log } from '../../log';
import { ownPath } from '../../ownPaths';
import { isOwnJsonRequest, type HostRules } from '../../request/hosts';
import {
  requestKey,
  STATIC_DIR,
  toRequest,
  type AstroFailure,
  type AstroRequest,
  type AstroResult,
} from './key';
import { astroId } from './plugin';

const PLUGIN = ownPath('#internal/frameworks/astro/plugin');
const FILE = Symbol.for('soroe.astro.file');

/** True when the project's bunfig.toml lists `@soroe/soroe/astro/plugin`. */
export function usesAstro(config: ResolvedConfig): boolean {
  return config.plugins.some((p) => resolve(p) === PLUGIN);
}

const css = new Map<string, string[]>();
const mtimes = new Map<string, number>();
let registered = false;

/**
 * `@astrojs/compiler`. Astro itself no longer brings it (Astro 7 compiles with
 * `@astrojs/compiler-rs`), so a project that only has `astro` gets told what to install.
 */
export async function astroCompiler<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    throw new Error(
      'Stories of .astro files need the package @astrojs/compiler, which Astro does not install. Add it with "bun add -d @astrojs/compiler".',
      { cause: error },
    );
  }
}

/** Compiles `.astro` files when the server imports them (once per process). */
function register(): void {
  if (registered) return;
  registered = true;
  Bun.plugin({
    name: 'soroe:astro-server',
    setup(build) {
      build.onResolve({ filter: /^astro:assets$/u }, () => ({
        path: ownPath('#internal/frameworks/astro/mocks/assets'),
      }));
      build.onLoad({ filter: /\.astro$/u }, async ({ path }) => {
        const { transform } = await astroCompiler(() => import('@astrojs/compiler'));
        const file = Bun.file(path);
        mtimes.set(path, file.lastModified);
        const result = await transform(await file.text(), {
          filename: path,
          internalURL: 'astro/runtime/server/index.js',
          resolvePath: (s) => Promise.resolve(s),
        });
        const errors = result.diagnostics.filter(
          (d) => (d.severity as number) === 1 /* DiagnosticSeverity.Error */,
        );
        if (errors.length > 0) throw new Error(`${path}: ${errors.map((d) => d.text).join('\n')}`);
        css.set(path, result.css);
        // Tag the component with its file so prerendering can name it like the browser does
        const code = result.code.replace(
          /^export default (\$\$\w+);$/mu,
          (_, name: string) =>
            `${name}[Symbol.for('soroe.astro.file')] = ${JSON.stringify(path)};\nexport default ${name};`,
        );
        return { contents: code, loader: 'ts', resolveDir: dirname(path) };
      });
    },
  });
}

/** Drops compiled `.astro` modules (and the project modules that import them) after an edit. */
function invalidate(root: string): void {
  const stale = [...mtimes].some(([path, t]) => Bun.file(path).lastModified !== t);
  if (!stale) return;
  mtimes.clear();
  css.clear();
  // Bun keeps imported ES modules in require.cache too; removing them makes the next import re-run the plugin
  // oxlint-disable-next-line unicorn/prefer-module -- Bun のモジュールキャッシュはここからしか消せない
  const { cache } = require;
  for (const key of Object.keys(cache))
    if (key.startsWith(root + sep) && !key.includes(`${sep}node_modules${sep}`))
      // oxlint-disable-next-line typescript/no-dynamic-delete -- キャッシュのキーはファイルのパス。消すこと自体が目的
      delete cache[key];
}

type Container = experimental_AstroContainer;
type ComponentFactory = Parameters<Container['renderToString']>[0];

/** Compiled `.astro` modules default-export a function (the component factory). */
function isComponentFactory(v: unknown): v is ComponentFactory {
  return typeof v === 'function';
}

/** Integrations whose server renderer is used for framework components inside `.astro` files. */
const INTEGRATIONS = ['@astrojs/react', '@astrojs/preact', '@astrojs/vue', '@astrojs/svelte'];

type LoadRenderers = typeof LoadRenderersFn;
type AstroRenderer = Parameters<LoadRenderers>[0][number];

function isRenderer(v: unknown): v is AstroRenderer {
  return isRecord(v) && typeof v['name'] === 'string' && v['serverEntrypoint'] !== undefined;
}

/** The container renderers of the Astro integrations the project has installed. */
async function containerRenderers(): Promise<AstroRenderer[]> {
  const found = await Promise.all(
    INTEGRATIONS.map(async (name) => {
      try {
        const mod: unknown = await import(`${name}/container-renderer`);
        const get: unknown = isRecord(mod) ? mod['getContainerRenderer'] : undefined;
        const renderer: unknown =
          typeof get === 'function' ? Reflect.apply(get, undefined, []) : undefined;
        return isRenderer(renderer) ? [renderer] : [];
      } catch {
        return [];
      }
    }),
  );
  return found.flat();
}

let container: Promise<Container> | undefined;

function getContainer(): Promise<Container> {
  container ??= (async (): Promise<Container> => {
    const [{ experimental_AstroContainer: AstroContainer }, { loadRenderers }, found] =
      await Promise.all([
        import('astro/container'),
        import('astro/virtual-modules/container.js'),
        containerRenderers(),
      ]);
    const renderers = await loadRenderers(found);
    return AstroContainer.create({ renderers });
  })();
  return container;
}

async function importComponent(file: string): Promise<unknown> {
  const mod: unknown = await import(file);
  return isRecord(mod) ? mod['default'] : undefined;
}

async function renderAstro(root: string, req: AstroRequest): Promise<AstroResult> {
  register();
  invalidate(root);
  const file = resolve(process.cwd(), req.id);
  if (!file.endsWith('.astro') || !file.startsWith(root + sep))
    throw new Error(`astro: ${req.id} is not an .astro file of this project`);
  const component = await importComponent(file);
  if (!isComponentFactory(component))
    throw new Error(`astro: ${req.id} does not default-export a component`);
  const astro = await getContainer();
  const html = await astro.renderToString(component, {
    props: req.props,
    slots: req.slots,
  });
  return { html, css: [...css.values()].flat() };
}

function isRequest(v: unknown): v is AstroRequest {
  return isRecord(v) && typeof v['id'] === 'string' && isRecord(v['props']) && isRecord(v['slots']);
}

/** `POST /__soroe/astro` of the dev server (404 unless the project uses the Astro plugin). */
export function astroHandler(
  config: () => ResolvedConfig,
  hosts?: () => HostRules,
): (req: Request) => Promise<Response> {
  return async (req) => {
    const { root } = config();
    if (!usesAstro(config())) return new Response('Not found', { status: 404 });
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    // rendering runs the project's components on this machine: only for the catalog's own page
    if (!isOwnJsonRequest(req, hosts?.())) return new Response('Forbidden', { status: 403 });
    const body: unknown = await req.json().catch(() => undefined);
    if (!isRequest(body)) return new Response('Bad request', { status: 400 });
    try {
      return Response.json(await renderAstro(root, body));
    } catch (error) {
      log.error(String(error));
      return new Response(error instanceof Error ? (error.stack ?? error.message) : String(error), {
        status: 500,
      });
    }
  };
}

async function storyRequests(file: string): Promise<AstroRequest[]> {
  const { composeStories } = await import('../../story/portable');
  const mod: unknown = await import(file);
  if (!isRecord(mod)) return [];
  const stories = composeStories(mod, {
    defaultRender: (component, args) => ({ component, args }),
  });
  return Object.values(stories).flatMap((story) => {
    try {
      const out: unknown = story();
      if (!isRecord(out)) return [];
      const { component, args } = out;
      const path: unknown =
        isRecord(component) || typeof component === 'function'
          ? Reflect.get(component, FILE)
          : undefined;
      if (typeof path !== 'string' || !isRecord(args)) return [];
      return [toRequest(astroId(path), args)];
    } catch {
      return [];
    }
  });
}

/** Static build: the HTML of every Astro story with its initial args, as `astro/<key>.json`. */
export async function prerenderAstro(
  config: ResolvedConfig,
  modules: string[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!usesAstro(config)) return out;
  register();
  const storyFiles = modules.filter((f) => !isVirtual(f));
  const sources = await Promise.all(storyFiles.map((f) => Bun.file(f).text()));
  const files = storyFiles.filter((_, i) => sources[i]?.includes('.astro') === true);
  const perFile = await Promise.all(files.map((f) => storyRequests(f)));
  const requests = perFile.flat();
  // One story that throws is shown as its error in the catalog: the others are still built
  const results = await Promise.all(
    requests.map(async (req) => {
      try {
        return await renderAstro(config.root, req);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        log.warn(`astro: ${req.id} could not be drawn: ${message}`);
        return { error: message } satisfies AstroFailure;
      }
    }),
  );
  requests.forEach((req, i) => {
    out.set(join(STATIC_DIR, `${requestKey(req)}.json`), JSON.stringify(results[i]));
  });
  // The list tells the preview it runs from a static build (no render endpoint to ask)
  const keys = [...out.keys()].map((p) => p.slice(STATIC_DIR.length + 1, -'.json'.length));
  out.set(join(STATIC_DIR, 'index.json'), JSON.stringify(keys));
  return out;
}
