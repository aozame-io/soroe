/**
 * What Nuxt's build does to each module, on the code Bun is about to bundle: auto-imports (with
 * the project's own `unimport`, the library Nuxt uses), components of templates, keys of
 * `useState` / `useFetch` / ..., and the `import.meta.client` family of constants.
 */
import { isRecord } from '../../guards';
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

/** Where a string, template, comment or regular expression that starts at `i` ends (or `i`). */
function skipLiteral(code: string, i: number): number {
  const ch = code.charAt(i);
  if (ch === '"' || ch === "'") {
    let end = i + 1;
    while (end < code.length && code.charAt(end) !== ch) end += code.charAt(end) === '\\' ? 2 : 1;
    return end + 1;
  }
  if (ch === '`') {
    let end = i + 1;
    while (end < code.length && code.charAt(end) !== '`') {
      if (code.startsWith('${', end)) end = closing(code, end + 1).end + 1;
      else end += code.charAt(end) === '\\' ? 2 : 1;
    }
    return end + 1;
  }
  if (ch !== '/') return i;
  if (code.startsWith('//', i)) {
    const end = code.indexOf('\n', i);
    return end === -1 ? code.length : end;
  }
  if (code.startsWith('/*', i)) {
    const end = code.indexOf('*/', i + 2);
    return end === -1 ? code.length : end + 2;
  }
  // A regular expression can only follow an operator or an opening bracket
  if (!/[(,=:[!&|?{};>]\s*$/u.test(code.slice(Math.max(0, i - 20), i))) return i;
  const regex = /^\/(?:[^\\/[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\//u.exec(code.slice(i));
  return regex === null ? i : i + regex[0].length;
}

/** The bracket that closes the one at `open`, and how many commas are directly inside. */
function closing(code: string, open: number): { end: number; commas: number; last: number } {
  let depth = 0;
  let commas = 0;
  let last = open;
  for (let i = open; i < code.length;) {
    const next = skipLiteral(code, i);
    if (next !== i) {
      if (!/^\/[/*]/u.test(code.slice(i, i + 2))) last = next - 1;
      i = next;
      continue;
    }
    const ch = code.charAt(i);
    if (/[([{]/u.test(ch)) depth += 1;
    else if (/[)\]}]/u.test(ch)) {
      depth -= 1;
      if (depth === 0) return { end: i, commas, last };
    } else if (ch === ',' && depth === 1) commas += 1;
    if (!/\s/u.test(ch)) last = i;
    i += 1;
  }
  return { end: -1, commas, last };
}

/** Skips the type arguments of `useState<Record<string, () => void>>(`. */
function afterTypeArguments(code: string, start: number): number {
  if (code.charAt(start) !== '<') return start;
  let depth = 0;
  for (let i = start; i < code.length; i += 1) {
    if (code.charAt(i) === '<') depth += 1;
    else if (code.charAt(i) === '>' && code.charAt(i - 1) !== '=') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return start;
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
