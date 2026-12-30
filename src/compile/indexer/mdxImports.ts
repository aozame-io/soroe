/** The imports of a compiled MDX page: packages, and other pages. */
import { isAbsolute } from 'node:path';

import { Path } from '../../shared/model/names';
import { readJson } from '../../shared/model/read';
import { ownPath } from '../../shared/ownPaths';

/** Bare specifiers of `import` / `export … from` statements (not "from" in the page's text). */
const BARE_IMPORT = /^(?<head>(?:import|export)\b[^'";]*?)"(?<spec>[^"./\n][^"\n]*)"/gmu;

/** Storybook's doc blocks modules, which pages written for Storybook import: soroe's blocks. */
const STORYBOOK_BLOCKS = new Set(['@storybook/addon-docs/blocks', '@storybook/blocks']);

/** The compiled page lives outside the project, so packages are resolved from the page's own folder. */
export async function resolveBareImports(code: string, fromDir: string): Promise<string> {
  const specs = [...new Set([...code.matchAll(BARE_IMPORT)].map((m) => m.groups?.['spec'] ?? ''))];
  const resolved = new Map(
    await Promise.all(
      specs.map(
        async (spec) =>
          [
            spec,
            STORYBOOK_BLOCKS.has(spec)
              ? ownPath('#internal/ui/preview/mdx/blocks')
              : await Bun.resolve(spec, fromDir).catch(() => spec),
          ] as const,
      ),
    ),
  );
  return code.replaceAll(
    BARE_IMPORT,
    (_m, head: string, spec: string) => `${head}${JSON.stringify(resolved.get(spec) ?? spec)}`,
  );
}

/** `import` / `export … from` of another page. The compiler has made the path absolute. */
const PAGE_IMPORT = /^(?<head>(?:import|export)\b[^'";]*?)(?<path>"(?:[^"\\\n]|\\.)*\.mdx")/gmu;

/** Points a page's imports of other pages at their compiled files: Bun has no loader for `.mdx`. */
export function importedPages(
  js: string,
  target: (page: string) => string,
): { code: string; pages: string[] } {
  const pages = new Set<string>();
  const code = js.replaceAll(PAGE_IMPORT, (whole, head: string, literal: string) => {
    const page = readJson(Path, literal);
    if (page === undefined || !isAbsolute(page)) return whole;
    pages.add(page);
    return `${head}${JSON.stringify(target(page))}`;
  });
  return { code, pages: [...pages] };
}
