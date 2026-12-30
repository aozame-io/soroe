/** What the hooks of a Vite plugin get as `this`. */
import { isRecord, stringOr } from '../../shared/guards';
import { log } from '../../shared/log';
import type { Plugin } from './filter';
import type { ViteProject } from './types';

export type Loaded = { code: string; moduleType?: string | undefined };

type Host = {
  /** Collects the files the module was made from. */
  files: string[];
  resolve: (source: string, importer: string) => Promise<string | undefined>;
  load: (id: string) => Promise<Loaded | undefined>;
};

const messageOf = (value: unknown): string =>
  isRecord(value) || value instanceof Error
    ? stringOr(Reflect.get(value, 'message'), '')
    : String(value);

/** The browser's half of the config, as Vite's environments have it. */
function environmentOf({ resolved }: ViteProject): object {
  const environments = isRecord(resolved['environments']) ? resolved['environments'] : {};
  const client = isRecord(environments['client']) ? environments['client'] : {};
  return {
    name: 'client',
    mode: 'build',
    config: { ...resolved, ...client, consumer: 'client' },
    getTopLevelConfig: () => resolved,
    logger: resolved['logger'],
  };
}

export function hookContext(project: ViteProject, plugin: Plugin, host: Host): object {
  const { vite } = project;
  const name = stringOr(plugin['name'], 'plugin');
  const print =
    (level: 'info' | 'warn') =>
    (value: unknown): void => {
      const text: unknown =
        typeof value === 'function' ? Reflect.apply(value, undefined, []) : value;
      log[level](`${name}: ${messageOf(text)}`);
    };
  return {
    meta: {
      viteVersion: vite['version'],
      rollupVersion: vite['rollupVersion'],
      rolldownVersion: vite['rolldownVersion'],
      watchMode: false,
    },
    environment: environmentOf(project),
    pluginName: name,
    resolve: async (source: string, importer?: string) => {
      const id = await host.resolve(source, importer ?? '');
      return id === undefined
        ? null
        : { id, external: false, moduleSideEffects: null, meta: {}, attributes: {} };
    },
    load: async ({ id }: { id: string }) => {
      const loaded = await host.load(id);
      return { id, code: loaded?.code ?? null };
    },
    parse: (code: string, options?: unknown): unknown => {
      const parse = vite['parseAst'];
      if (typeof parse !== 'function') throw new Error(`${name} needs Vite 5.1 or later`);
      return Reflect.apply(parse, undefined, [code, options]);
    },
    addWatchFile: (file: string) => {
      host.files.push(file);
    },
    getWatchFiles: () => host.files,
    getModuleInfo: () => null,
    getModuleIds: () => [][Symbol.iterator](),
    getCombinedSourcemap: () => ({ version: 3, sources: [], names: [], mappings: '' }),
    emitFile: () => {
      throw new Error(`${name} adds files to Vite's bundle, which Soroe does not support`);
    },
    warn: print('warn'),
    info: print('info'),
    debug: () => undefined,
    error: (error: unknown): never => {
      throw error instanceof Error ? error : new Error(`${name}: ${messageOf(error)}`);
    },
  };
}
