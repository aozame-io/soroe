/**
 * The MDX compilers under test, behind the call soroe makes:
 *   compile(source, { jsxImportSource, baseUrl }) → JS module text
 * Each module in `engine-*.ts` exports exactly that, so @soroe/addon-mdx can load any of
 * them in place of '@mdx-js/mdx' (see build.ts). `baseUrl` is emulated for the Rust compilers,
 * which have no such option: relative import specifiers become file URLs, like @mdx-js/mdx does.
 */
export type Compile = (
  source: string,
  options: { jsxImportSource: string; baseUrl: string },
) => Promise<string>;

export const ENGINES = {
  /** @mdx-js/mdx 3.1.1, what @soroe/addon-mdx uses when mdxPluginOptions are given (unified: micromark → remark → rehype → estree). */
  js: 'engine-js.ts',
  /** The official Rust port (crates.io mdxjs 1.0.4) through a 20-line napi-rs addon built by mdx.ts. */
  'mdxjs-rs': 'engine-mdxjs-rs.ts',
  /** satteri 0.11.7: Rust parser/compiler with prebuilt npm binaries; @soroe/addon-mdx's default. */
  satteri: 'engine-satteri.ts',
} as const;
export type EngineName = keyof typeof ENGINES;

/** @rspress/mdx-rs is a fork of mdxjs-rs with Rspress's transforms (toc, links, html) baked in and
 *  no jsxImportSource option, so it can't serve soroe. Timed in compile.ts as a reference only. */
export const REFERENCE_ONLY = ['rspress-mdx-rs'] as const;

/** Only top-level `import`/`export … from` lines: the same text inside a code block is a string literal. */
const TOP_IMPORT =
  /^(?<head>(?:import|export)\b[^'";]*?(?:\bfrom\s*)?)(?<q>["'])(?<spec>[^"'\n]*)\k<q>/gmu;

/** Relative specifiers → file URLs (what @mdx-js/mdx's baseUrl does), and every specifier in
 *  double quotes like @mdx-js/mdx prints them (soroe's post-processing expects that). */
export const withBaseUrl = (code: string, baseUrl: string): string =>
  code.replaceAll(
    TOP_IMPORT,
    (_m, head: string, _q: string, spec: string) =>
      `${head}${JSON.stringify(spec.startsWith('./') || spec.startsWith('../') ? new URL(spec, baseUrl).href : spec)}`,
  );

export async function load(name: EngineName): Promise<Compile> {
  const mod = (await import(`./${ENGINES[name]}`)) as { compile: Compile };
  return async (source, options) => String(await mod.compile(source, options));
}
