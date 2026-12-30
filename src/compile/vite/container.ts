/**
 * Runs the hooks of the project's Vite plugins (`resolveId`, `load`, `transform`) one module at a
 * time, in the order and with the context Vite gives them.
 */
// oxlint-disable no-await-in-loop -- プラグインは Vite と同じく 1 つずつ順に呼ぶ
// oxlint-disable node/no-sync -- 解決は 1 つずつ、同期の Bun.resolveSync で足りる
import { dirname, isAbsolute, join } from 'node:path';

import { isRecord, stringOr } from '../../shared/guards';
import { packageEntry } from '../bundler/singleCopy';
import { isFile } from '../styles/resolve';
import { hookContext, type Loaded } from './context';
import { hookOf, type Plugin } from './filter';
import type { ViteProject } from './types';

export const withoutQuery = (id: string): string => id.replace(/[?#].*$/u, '');
export const queryOf = (id: string): string => /\?.*$/u.exec(id)?.[0] ?? '';

const LANGUAGES = new Set(['js', 'jsx', 'ts', 'tsx']);
/** `ts` for `a.mts`, `jsx` for `virtual:icon.jsx`; undefined for what is no script. */
export function scriptType(id: string): 'js' | 'jsx' | 'ts' | 'tsx' | undefined {
  const type = /\.[cm]?(?<type>[jt]sx?)$/u.exec(withoutQuery(id))?.groups?.['type'];
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 上の 4 つのどれか
  return type !== undefined && LANGUAGES.has(type) ? (type as 'js') : undefined;
}

const isPre = (plugin: Plugin): boolean => plugin['enforce'] === 'pre';

/** Where Bun finds `spec` by itself, for an import made in the folder `dir`. */
export function nativeFile(spec: string, dir: string): string | undefined {
  try {
    return Bun.resolveSync(spec, dir);
  } catch {
    return undefined;
  }
}

export class Container {
  readonly project: ViteProject;
  readonly #early: Plugin[];
  readonly #late: Plugin[];
  #started: Promise<void> | undefined;

  constructor(project: ViteProject) {
    this.project = project;
    this.#early = project.plugins.filter((p) => isPre(p));
    this.#late = project.plugins.filter((p) => !isPre(p));
  }

  has(hook: 'resolveId' | 'load' | 'transform'): boolean {
    return this.project.plugins.some((p) => hookOf(p, hook) !== undefined);
  }

  /** True when a plugin transforms compiled scripts, which the source has to become first. */
  get #transformsScripts(): boolean {
    return this.#late.some((p) => hookOf(p, 'transform') !== undefined);
  }

  /** True if a plugin with `enforce: 'pre'` may transform the module `id`. */
  transformsEarly(id: string, moduleType?: string): boolean {
    const subject = moduleType === undefined ? { id } : { id, moduleType };
    return this.#early.some((p) => hookOf(p, 'transform')?.matches(subject) === true);
  }

  /** `buildStart` of every plugin: some prepare there what their other hooks use. */
  #start(): Promise<void> {
    this.#started ??= (async () => {
      const { resolved, plugins } = this.project;
      // oxlint-disable-next-line no-restricted-syntax -- one after another, in the order of the plugins, as in Vite
      for (const plugin of plugins) {
        const hook = hookOf(plugin, 'buildStart');
        if (hook === undefined) continue;
        await Reflect.apply(hook.handler, this.#context(plugin, []), [
          isRecord(resolved['build']) ? (resolved['build']['rollupOptions'] ?? {}) : {},
        ]);
      }
    })();
    return this.#started;
  }

  #context(plugin: Plugin, files: string[]): object {
    return hookContext(this.project, plugin, {
      files,
      resolve: (source, importer) => this.resolve(source, importer, plugin),
      load: (id) => this.load(id, files),
    });
  }

  /** An alias of the config, applied; undefined when none matches. */
  alias(spec: string): string | undefined {
    // oxlint-disable-next-line no-restricted-syntax -- the first alias that matches wins
    for (const { find, replacement } of this.project.aliases) {
      if (typeof find === 'string') {
        if (spec === find || spec.startsWith(find.endsWith('/') ? find : `${find}/`))
          return replacement + spec.slice(find.length);
        continue;
      }
      find.lastIndex = 0;
      if (find.test(spec)) {
        find.lastIndex = 0;
        return spec.replace(find, replacement);
      }
    }
    return undefined;
  }

  /** The file an import names without any plugin: aliases, `/src/…` from the root, then as Bun does. */
  file(spec: string, dir: string): string | undefined {
    const query = queryOf(spec);
    const bare = withoutQuery(spec);
    const aliased = this.alias(bare);
    const target = aliased ?? bare;
    if (isAbsolute(target)) {
      const found = nativeFile(target, dir) ?? nativeFile(join(this.project.root, target), dir);
      return found === undefined ? undefined : found + query;
    }
    const found =
      (aliased === undefined || target.startsWith('.')
        ? undefined
        : packageEntry(target, this.project.root)) ??
      nativeFile(target, aliased === undefined ? dir : this.project.root);
    return found === undefined ? undefined : found + query;
  }

  /**
   * The id of the module that `source`, imported by `importer`, stands for: an absolute path (maybe
   * with a query) or the id a plugin made up. Undefined when nothing knows it.
   */
  async resolve(source: string, importer: string, except?: Plugin): Promise<string | undefined> {
    await this.#start();
    const dir = isAbsolute(importer) ? dirname(withoutQuery(importer)) : this.project.root;
    const spec = this.alias(source) ?? source;
    return (
      (await this.#ask(this.#early, spec, importer, except)) ??
      this.file(source, dir) ??
      (await this.#ask(this.#late, spec, importer, except))
    );
  }

  async #ask(
    plugins: readonly Plugin[],
    source: string,
    importer: string,
    except: Plugin | undefined,
  ): Promise<string | undefined> {
    // oxlint-disable-next-line no-restricted-syntax -- the first plugin that answers wins, and the rest are not asked, as in Vite
    for (const plugin of plugins) {
      const hook = plugin === except ? undefined : hookOf(plugin, 'resolveId');
      if (hook?.matches({ id: source }) !== true) continue;
      const answer: unknown = await Reflect.apply(hook.handler, this.#context(plugin, []), [
        source,
        importer === '' ? undefined : importer,
        { attributes: {}, custom: {}, isEntry: false, ssr: false, scan: false },
      ]);
      const id = isRecord(answer) ? answer['id'] : answer;
      if (typeof id === 'string' && id !== '') return id;
    }
    return undefined;
  }

  /** What a plugin's `load` gives for `id`. */
  async load(id: string, files: string[] = []): Promise<Loaded | undefined> {
    await this.#start();
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (const plugin of this.project.plugins) {
      const hook = hookOf(plugin, 'load');
      if (hook?.matches({ id }) !== true) continue;
      const answer: unknown = await Reflect.apply(hook.handler, this.#context(plugin, files), [
        id,
        { ssr: false },
      ]);
      if (typeof answer === 'string') return { code: answer };
      if (isRecord(answer) && typeof answer['code'] === 'string')
        return { code: answer['code'], moduleType: stringOr(answer['moduleType']) };
    }
    return undefined;
  }

  async #transform(
    plugins: readonly Plugin[],
    loaded: Loaded,
    id: string,
    files: string[],
  ): Promise<Loaded> {
    let { code, moduleType } = loaded;
    // oxlint-disable-next-line no-restricted-syntax -- each plugin gets the code the one before it returned
    for (const plugin of plugins) {
      const hook = hookOf(plugin, 'transform');
      const subject = moduleType === undefined ? { id, code } : { id, code, moduleType };
      if (hook?.matches(subject) !== true) continue;
      const answer: unknown = await Reflect.apply(hook.handler, this.#context(plugin, files), [
        code,
        id,
        { ssr: false, moduleType },
      ]);
      if (typeof answer === 'string') code = answer;
      else if (isRecord(answer)) {
        code = stringOr(answer['code'], code);
        moduleType = stringOr(answer['moduleType'], moduleType);
      }
    }
    return { code, moduleType };
  }

  /** The first half of the transforms: plugins with `enforce: 'pre'`, on the source as written. */
  async early(code: string, id: string, files: string[] = []): Promise<Loaded> {
    await this.#start();
    return this.#transform(this.#early, { code, moduleType: scriptType(id) }, id, files);
  }

  /** Every transform of a script, with TypeScript and JSX compiled in between if a plugin needs it. */
  async script(code: string, id: string, type: string | undefined): Promise<Loaded> {
    const early = await this.early(code, id);
    return this.late(early.code, id, early.moduleType ?? type ?? 'js');
  }

  /** The other plugins, which Vite gives plain JavaScript: `code` is compiled first if needed. */
  async late(code: string, id: string, from: string): Promise<Loaded> {
    if (!this.#transformsScripts) return { code, moduleType: from };
    await this.#start();
    const isSource = from === 'js' ? /\.[cm]?jsx?$/u.test(withoutQuery(id)) : LANGUAGES.has(from);
    const plain = isSource ? await this.#compile(code, from) : code;
    const type = isSource ? 'js' : from;
    const late = await this.#transform(this.#late, { code: plain, moduleType: type }, id, []);
    // Left as it was when no plugin changed it: Bun compiles the original better (Fast Refresh)
    return late.code === plain
      ? { code, moduleType: from }
      : { code: late.code, moduleType: late.moduleType ?? type };
  }

  /** TypeScript and JSX → JavaScript, with the project's Vite. */
  async #compile(code: string, type: string): Promise<string> {
    const { vite, jsxImportSource } = this.project;
    const name = `module.${type === 'js' ? 'jsx' : type}`;
    const oxc = vite['transformWithOxc'];
    const esbuild = vite['transformWithEsbuild'];
    const result: unknown =
      typeof oxc === 'function'
        ? await Reflect.apply(oxc, undefined, [
            code,
            name,
            {
              sourcemap: false,
              jsx: {
                runtime: 'automatic',
                ...(jsxImportSource === undefined ? {} : { importSource: jsxImportSource }),
              },
            },
          ])
        : typeof esbuild === 'function'
          ? await Reflect.apply(esbuild, undefined, [
              code,
              name,
              {
                sourcemap: false,
                jsx: 'automatic',
                ...(jsxImportSource === undefined ? {} : { jsxImportSource }),
              },
            ])
          : undefined;
    return isRecord(result) ? stringOr(result['code'], code) : code;
  }
}

const containers = new WeakMap<ViteProject, Container>();

export function containerOf(project: ViteProject): Container {
  let container = containers.get(project);
  if (container === undefined) {
    container = new Container(project);
    containers.set(project, container);
  }
  return container;
}

export const exists = (id: string): boolean => isAbsolute(id) && isFile(withoutQuery(id));
