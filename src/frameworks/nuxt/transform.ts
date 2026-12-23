/**
 * What Nuxt's build does to each module, on the code Bun is about to bundle: auto-imports (with
 * the project's own `unimport`, the library Nuxt uses), components of templates, keys of
 * `useState` / `useFetch` / ..., and the `import.meta.client` family of constants.
 */
import { isRecord } from '../../guards';
import { afterTypeArguments, closing } from '../../plugins/brackets';
import type { NuxtComponent, NuxtManifest } from './project';

type Inject = (code: string, id: string) => Promise<string>;

/** `code` with the imports it needs, added by unimport. */
async function createInject(manifest: NuxtManifest): Promise<Inject> {
  const lib: unknown = await import(await Bun.resolve('unimport', manifest.nuxtDir));
  const factory = isRecord(lib) ? lib['createUnimport'] : undefined;
  if (typeof factory !== 'function') throw new Error('nuxt: this version of unimport is not known');
  const unimport: unknown = Reflect.apply(factory, undefined, [
    { imports: manifest.imports, virtualImports: ['#imports'], addons: { vueTemplate: true } },
  ]);
  const inject = isRecord(unimport) ? unimport['injectImports'] : undefined;
  if (typeof inject !== 'function') throw new Error('nuxt: this version of unimport is not known');
  return async (code, id) => {
    const result: unknown = await Reflect.apply(inject, unimport, [code, id]);
    return isRecord(result) && typeof result['code'] === 'string' ? result['code'] : code;
  };
}

/** The component of each name; of a `.client` / `.server` pair, the client one. */
export function componentMap(components: readonly NuxtComponent[]): Map<string, NuxtComponent> {
  const map = new Map<string, NuxtComponent>();
  for (const c of components)
    if (!map.has(c.name) || map.get(c.name)?.mode === 'server') map.set(c.name, c);
  return map;
}

/** `product-card` / `productCard` → `ProductCard`. */
const pascal = (name: string): string =>
  name
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');

export function componentImport(local: string, { export: name, filePath }: NuxtComponent): string {
  return `import { ${name} as ${local} } from ${JSON.stringify(filePath)};`;
}

const RESOLVE =
  /(?<=[\s(=;])_?resolveComponent\(\s*(?<quote>["'`])(?<name>[^"'`]+)\k<quote>[^)]*\)/gu;

/**
 * `_resolveComponent("ProductCard")` (what Vue compiles a tag to) → the imported component. As in
 * Nuxt, except that `Lazy` components load at once: a story has nothing to wait for.
 */
export function injectComponents(
  code: string,
  components: Map<string, NuxtComponent>,
  id: string,
): string {
  const imports = new Map<string, string>();
  const out = code.replaceAll(RESOLVE, (whole: string, _quote: string, tag: string) => {
    const name = pascal(tag);
    const found = components.get(name) ?? components.get(name.replace(/^Lazy(?=[A-Z])/u, ''));
    // A component that uses itself is resolved by Vue
    if (found === undefined || found.filePath === id) return whole;
    const local = `__nuxt_component_${found.name}`;
    imports.set(local, componentImport(local, found));
    return local;
  });
  return imports.size === 0 ? code : `${[...imports.values()].join('\n')}\n${out}`;
}

/** Adds the last argument that Nuxt generates: a key which is the same for the same call. */
export function injectKeys(code: string, keyed: NuxtManifest['keyed'], id: string): string {
  const lengths = new Map(keyed.map((k) => [k.name, k.argumentLength]));
  // Not a method, a declaration or a longer name
  const calls = [
    ...code.matchAll(/(?<![\w$.]|function\s+)(?<name>(?:use|callOnce)[\w$]*)\s*(?=[<(])/gu),
  ];
  const edits: [at: number, text: string][] = [];
  calls.forEach((m, n) => {
    const max = lengths.get(m.groups?.['name'] ?? '');
    if (max === undefined) return;
    const open = afterTypeArguments(code, m.index + m[0].length);
    if (code.charAt(open) !== '(') return;
    const { end, commas, last } = closing(code, open);
    if (end === -1) return;
    const inside = code.slice(open + 1, end);
    const empty = last === open;
    const trailing = code.charAt(last) === ',';
    const count = empty ? 0 : commas + (trailing ? 0 : 1);
    if (count >= max || inside.trimStart().startsWith('...')) return;
    const key = JSON.stringify(`$${Bun.hash(`${id}:${n}`).toString(36)}`);
    edits.push([last + 1, empty || trailing ? key : `, ${key}`]);
  });
  let out = code;
  for (const [at, text] of edits.toSorted(([a], [b]) => b - a))
    out = out.slice(0, at) + text + out.slice(at);
  return out;
}

const CONSTANTS: Record<string, string> = {
  client: 'true',
  browser: 'true',
  server: 'false',
  nitro: 'false',
  prerender: 'false',
  dev: 'false',
  test: 'false',
};

/** The constants Nuxt's build puts in for the browser (Bun's dev server takes no `define`). */
export function injectConstants(code: string): string {
  if (!/\b(?:import\.meta|process)\.|__NUXT_/u.test(code)) return code;
  return (
    code
      // Bun's dev server calls an import as a method of its module, which these browser functions refuse
      .replaceAll(
        /\bglobalThis\.(?<name>(?:request|cancel)IdleCallback)(?=\s*\|\|)/gu,
        'globalThis.$<name>?.bind(globalThis)',
      )
      .replaceAll(
        /\b(?:import\.meta|process)\.(?<name>client|browser|server|nitro|prerender|dev|test)\b(?!\s*=[^=])/gu,
        (whole: string, name: string) => CONSTANTS[name] ?? whole,
      )
      .replaceAll('__NUXT_ASYNC_CONTEXT__', 'false')
      .replaceAll(/(?<![\w$.])__NUXT_VERSION__/gu, '""')
  );
}

/** `vite.define`, of `nuxt.config` and of modules. */
export function injectDefines(code: string, define: Record<string, string>): string {
  const names = Object.keys(define).toSorted((a, b) => b.length - a.length);
  if (!names.some((name) => code.includes(name))) return code;
  const all = names.map((name) => RegExp.escape(name)).join('|');
  return code.replaceAll(new RegExp(`(?<![\\w$."'])(?:${all})(?![\\w$"'])`, 'gu'), (name) => {
    const value = define[name] ?? name;
    return /^[\w$.]+$|^"[^"]*"$/u.test(value) ? value : `(${value})`;
  });
}

/** `import { UButton } from '#components'` → from its file, so that the others stay out. */
export function directComponents(code: string, components: Map<string, NuxtComponent>): string {
  return code.replaceAll(
    /\bimport\s*\{(?<names>[^}]*)\}\s*from\s*["']#components["'];?/gu,
    (_whole: string, names: string) =>
      names
        .split(',')
        .map((n) => n.trim())
        .filter((n) => n !== '')
        .map((item) => {
          const [name = '', local = name] = item.split(/\s+as\s+/u);
          const found = components.get(name) ?? components.get(name.replace(/^Lazy(?=[A-Z])/u, ''));
          if (found === undefined) throw new Error(`nuxt: #components has no ${name}`);
          return componentImport(local, found);
        })
        .join('\n'),
  );
}

export type Transform = {
  components: Map<string, NuxtComponent>;
  /** A module of the app (or of a layer): everything Nuxt adds. */
  app: Inject;
  /** A package made for Nuxt: `#imports` go straight to their modules, and the constants. */
  runtime: Inject;
};

const transforms = new WeakMap<NuxtManifest, Promise<Transform>>();

async function create(manifest: NuxtManifest): Promise<Transform> {
  const inject = await createInject(manifest);
  const components = componentMap(manifest.components);
  const constants = (code: string): string => injectDefines(injectConstants(code), manifest.define);
  return {
    components,
    app: async (code, id) => {
      const own = injectComponents(directComponents(code, components), components, id);
      return constants(await inject(injectKeys(own, manifest.keyed, id), id));
    },
    runtime: async (code, id) => {
      const own = directComponents(code, components);
      return constants(own.includes('#imports') ? await inject(own, id) : own);
    },
  };
}

export function transformOf(manifest: NuxtManifest): Promise<Transform> {
  let found = transforms.get(manifest);
  if (found === undefined) {
    found = create(manifest);
    transforms.set(manifest, found);
  }
  return found;
}
