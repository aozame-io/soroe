/**
 * MDX → JS. satteri (Rust) by default: ~30× faster than @mdx-js/mdx with the same output.
 * With compile options (remark / rehype plugins…) @mdx-js/mdx, the compiler they are written for;
 * `remark-gfm` alone, which Storybook's docs add for tables, stays with satteri: it has GFM built in.
 */
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Compiles one page. Relative imports in the result are absolute paths. */
export type MdxCompiler = (
  source: string,
  options: { file: string; jsxImportSource: string },
) => Promise<string>;
type CompileOptions = Record<string, unknown>;
type Run = (...args: unknown[]) => unknown;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const FILE_URL = /(?<q>["'])(?<url>file:\/\/(?:(?!\k<q>)[^\n])+)\k<q>/gu;
/** `import` / `export … from` statements at the start of a line. */
const MODULE_SPEC = /^(?<head>(?:import|export)\b[^'";]*?)(?<q>["'])(?<spec>[^"'\n]+)\k<q>/gmu;
const CONTENT_FN = '\nfunction _createMdxContent(';

const fn = (mod: unknown, key: string): Run | undefined => {
  const value = isRecord(mod) ? mod[key] : undefined;
  if (typeof value !== 'function') return undefined;
  return (...args) => {
    const out: unknown = Reflect.apply(value, undefined, args);
    return out;
  };
};

function satteri(mdxToJs: Run, gfm: boolean): MdxCompiler {
  return async (source, { file, jsxImportSource }) => {
    const out: unknown = await mdxToJs(source, {
      jsxImportSource,
      // On by default in satteri; off in @mdx-js/mdx and in Storybook (without remark-gfm).
      features: { gfm, frontmatter: false },
    });
    const code = isRecord(out) ? String(out['code']) : '';
    // No baseUrl option: relative imports are resolved against the page here. Only in the module's
    // head (satteri hoists import/export there), so code in a template literal below stays as is.
    const body = code.indexOf(CONTENT_FN);
    const head = body === -1 ? code : code.slice(0, body);
    return (
      head.replaceAll(MODULE_SPEC, (_m, start: string, _q: string, spec: string) => {
        const isRelative = spec.startsWith('./') || spec.startsWith('../');
        // through a URL, as @mdx-js/mdx's `baseUrl` does: a query (Vite's `?raw`) goes away
        const path = isRelative ? fileURLToPath(new URL(spec, pathToFileURL(file))) : spec;
        return `${start}${JSON.stringify(path)}`;
      }) + (body === -1 ? '' : code.slice(body))
    );
  };
}

function mdxJs(compile: Run, options: CompileOptions): MdxCompiler {
  return async (source, { file, jsxImportSource }) => {
    const out: unknown = await compile(source, {
      ...options,
      jsxImportSource,
      baseUrl: pathToFileURL(file).href,
    });
    // baseUrl turns relative imports into file URLs; Bun's bundler wants plain paths.
    return String(out).replaceAll(FILE_URL, (_m, _q: string, url: string) =>
      JSON.stringify(fileURLToPath(url)),
    );
  };
}

/** True for `{ remarkPlugins: [remarkGfm] }`: remark-gfm's own function, without options. */
function onlyGfm(options: CompileOptions): boolean {
  const { remarkPlugins, ...others } = options;
  if (Object.keys(others).length > 0 || !Array.isArray(remarkPlugins)) return false;
  const plugins: unknown[] = remarkPlugins;
  const entry: unknown[] = Array.isArray(plugins[0]) ? plugins[0] : plugins.slice(0, 1);
  const [plugin] = entry;
  return (
    plugins.length === 1 &&
    entry.length === 1 && // more: its options
    typeof plugin === 'function' &&
    plugin.name === 'remarkGfm' &&
    // what the package does and a plugin that only has its name would not
    String(plugin).includes('micromarkExtensions')
  );
}

/** Literal imports, so that tools that follow imports (knip, bundlers) see both packages. */
const IMPORTS = {
  satteri: () => import('satteri'),
  '@mdx-js/mdx': () => import('@mdx-js/mdx'),
} as const;
type Importer = (spec: keyof typeof IMPORTS) => Promise<unknown>;

/**
 * satteri, or @mdx-js/mdx when compile options are given (or satteri can't be loaded on this
 * platform). @mdx-js/mdx is an optional peer dependency: install it to use remark / rehype plugins.
 */
export async function createMdxCompiler(
  options: CompileOptions = {},
  load: Importer = (spec) => IMPORTS[spec](),
): Promise<MdxCompiler> {
  const errors: string[] = [];
  const gfm = onlyGfm(options);
  if (gfm || Object.keys(options).length === 0) {
    try {
      const run = fn(await load('satteri'), 'mdxToJs');
      if (run !== undefined) return satteri(run, gfm);
      errors.push('satteri: no mdxToJs export');
    } catch (error) {
      errors.push(`satteri: ${String(error)}`);
    }
  }
  try {
    const run = fn(await load('@mdx-js/mdx'), 'compile');
    if (run !== undefined) return mdxJs(run, options);
    errors.push('@mdx-js/mdx: no compile export');
  } catch (error) {
    errors.push(`@mdx-js/mdx: ${String(error)}`);
  }
  const why =
    Object.keys(options).length > 0 && !gfm
      ? 'mdxPluginOptions need @mdx-js/mdx'
      : 'satteri could not be loaded on this platform';
  throw new Error(
    `${why}. Install @mdx-js/mdx with "bun add -d @mdx-js/mdx". (${errors.join('; ')})`,
  );
}
