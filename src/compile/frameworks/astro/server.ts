/**
 * Server side of Astro support: compiles `.astro` with `@astrojs/compiler`, renders it with
 * Astro's Container API, and answers the preview's render requests (dev) or prerenders each
 * story's initial args (static build). `astro` and `@astrojs/compiler` load only when the
 * project lists the Astro plugin in bunfig.toml.
 */
import { join, resolve, sep } from 'node:path';

import type { experimental_AstroContainer } from 'astro/container';
import type { loadRenderers as LoadRenderersFn } from 'astro/virtual-modules/container.js';

import type { ResolvedConfig } from '../../../server/config/resolvedConfig';
import { isRecord } from '../../../shared/guards';
import { log } from '../../../shared/log';
import { readBody } from '../../../shared/model/read';
import { ownPath } from '../../../shared/ownPaths';
import { isOwnJsonRequest, type HostRules } from '../../../shared/request/hosts';
import { isVirtual } from '../../indexer/customIndexer';
import { css, mtimes, register } from './compile';
import {
  requestKey,
  STATIC_DIR,
  toRequest,
  UNREAD_FILE,
  type AstroFailure,
  type AstroRequest,
  type AstroResult,
} from './key';
import { AstroRequestModel } from './messages';
import { astroId } from './plugin';

const PLUGIN = ownPath('#internal/compile/frameworks/astro/plugin');
const FILE = Symbol.for('soroe.astro.file');

/** True when the project's bunfig.toml lists `@soroe/soroe/astro/plugin`. */
export function usesAstro(config: ResolvedConfig): boolean {
  return config.plugins.some((p) => resolve(p) === PLUGIN);
}

const isOwn = (path: string, root: string): boolean =>
  path.startsWith(root + sep) && !path.includes(`${sep}node_modules${sep}`);

/**
 * Drops the project's modules after an edit, so the next import reads them again. What an `.astro`
 * file imports (a helper, a data file) counts too: {@link remember} notes when each was read.
 */
function invalidate(root: string): void {
  const stale = [...mtimes].some(([path, t]) => Bun.file(path).lastModified !== t);
  if (!stale) return;
  mtimes.clear();
  css.clear();
  // Bun keeps imported ES modules in require.cache too; removing them makes the next import re-run the plugin
  // oxlint-disable-next-line unicorn/prefer-module -- Bun のモジュールキャッシュはここからしか消せない
  const { cache } = require;
  Object.keys(cache).forEach((key) => {
    if (isOwn(key, root))
      // oxlint-disable-next-line typescript/no-dynamic-delete -- キャッシュのキーはファイルのパス。消すこと自体が目的
      delete cache[key];
  });
}

/** Notes the project's modules that a render brought in, for {@link invalidate}. */
function remember(root: string): void {
  // oxlint-disable-next-line unicorn/prefer-module -- Bun のモジュールキャッシュはここからしか読めない
  Object.keys(require.cache).forEach((key) => {
    if (isOwn(key, root) && !mtimes.has(key)) mtimes.set(key, Bun.file(key).lastModified);
  });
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
async function containerRenderers(root: string): Promise<AstroRenderer[]> {
  const found = await Promise.all(
    INTEGRATIONS.map(async (name) => {
      try {
        // Looked for from the project: they are its packages, not Soroe's
        const mod: unknown = await import(await Bun.resolve(`${name}/container-renderer`, root));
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

type ContainerModule = { experimental_AstroContainer: typeof experimental_AstroContainer };
type RenderersModule = { loadRenderers: typeof LoadRenderersFn };

const isContainerModule = (v: unknown): v is ContainerModule =>
  isRecord(v) && typeof v['experimental_AstroContainer'] === 'function';
const isRenderersModule = (v: unknown): v is RenderersModule =>
  isRecord(v) && typeof v['loadRenderers'] === 'function';

/** A module of Astro, from the project: its renderers load the project's integrations from there. */
async function ofProject(spec: string, root: string): Promise<unknown> {
  const mod: unknown = await import(await Bun.resolve(spec, root));
  return mod;
}

function getContainer(root: string): Promise<Container> {
  container ??= (async (): Promise<Container> => {
    const [containers, loaders, found] = await Promise.all([
      ofProject('astro/container', root),
      ofProject('astro/virtual-modules/container.js', root),
      containerRenderers(root),
    ]);
    if (!isContainerModule(containers) || !isRenderersModule(loaders))
      throw new Error('astro: this version of Astro has no Container API');
    const renderers = await loaders.loadRenderers(found);
    return containers.experimental_AstroContainer.create({ renderers });
  })();
  return container;
}

async function importComponent(file: string): Promise<unknown> {
  const mod: unknown = await import(file);
  return isRecord(mod) ? mod['default'] : undefined;
}

async function renderAstro(root: string, req: AstroRequest): Promise<AstroResult> {
  register(root);
  invalidate(root);
  const file = resolve(process.cwd(), req.id);
  if (!file.endsWith('.astro') || !file.startsWith(root + sep))
    throw new Error(`astro: ${req.id} is not an .astro file of this project`);
  const component = await importComponent(file);
  if (!isComponentFactory(component))
    throw new Error(`astro: ${req.id} does not default-export a component`);
  const astro = await getContainer(root);
  const html = await astro.renderToString(component, {
    props: req.props,
    slots: req.slots,
  });
  remember(root);
  return { html, css: [...css.values()].flat() };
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
    const body = await readBody(AstroRequestModel, req);
    if (body === undefined) return new Response('Bad request', { status: 400 });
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

async function storyRequests(file: string, unread: string[]): Promise<AstroRequest[]> {
  const { composeStories } = await import('../../../story/run/portable');
  let mod: unknown;
  try {
    mod = await import(file);
  } catch (error) {
    // The stories of this file show the error in the catalog: the other files are still built
    const message = `${file}: ${error instanceof Error ? error.message : String(error)}`;
    log.warn(`astro: could not read ${message}`);
    unread.push(message);
    return [];
  }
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
  register(config.root);
  const storyFiles = modules.filter((f) => !isVirtual(f));
  const sources = await Promise.all(storyFiles.map((f) => Bun.file(f).text()));
  const files = storyFiles.filter((_, i) => sources[i]?.includes('.astro') === true);
  const unread: string[] = [];
  const perFile = await Promise.all(files.map((f) => storyRequests(f, unread)));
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
  out.set(join(STATIC_DIR, UNREAD_FILE), JSON.stringify(unread));
  return out;
}
