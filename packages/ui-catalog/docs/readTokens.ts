/** tokens/*.css を読む。値の元は CSS だけにして、カタログの表も試験もここから作る。 */

/** 宣言のまとまり（セレクターと、その中の変数） */
type Block = { selectors: string[]; vars: Map<string, string> };

const COMMENT = /\/\*[\s\S]*?\*\//gu;
const BLOCK = /(?<selectors>[^{}]+)\{(?<body>[^{}]*)\}/gu;
const DECLARATION = /(?<name>--[\w-]+)\s*:\s*(?<value>[^;]+);/gu;

const variables = (body = ''): Map<string, string> =>
  new Map(
    Array.from(body.matchAll(DECLARATION), ({ groups }) => [
      groups?.['name'] ?? '',
      (groups?.['value'] ?? '').replaceAll(/\s+/gu, ' ').trim(),
    ]),
  );

/** 入れ子と @ 規則は tokens/ に無いので扱わない */
export function parseBlocks(css: string): Block[] {
  return Array.from(css.replaceAll(COMMENT, '').matchAll(BLOCK), ({ groups }) => ({
    selectors: (groups?.['selectors'] ?? '').split(',').map((x) => x.trim()),
    vars: variables(groups?.['body']),
  }));
}

export type Theme = 'light' | 'dark';

/** そのテーマで効く値。ダークは :root（ライト）に重ねる */
export function tokensOf(css: string, theme: Theme): Map<string, string> {
  const wanted = theme === 'dark' ? [':root', '[data-soroe-theme="dark"]'] : [':root'];
  return new Map(
    parseBlocks(css)
      .filter(({ selectors }) => wanted.some((w) => selectors.includes(w)))
      .flatMap(({ vars }) => vars.entries().toArray()),
  );
}

/** var(--…) を値までたどる。無い名前はそのまま残る */
export function resolveToken(tokens: ReadonlyMap<string, string>, name: string): string {
  const seen = new Set<string>();
  const follow = (value: string): string =>
    value.replaceAll(/var\((?<n>--[\w-]+)\)/gu, (whole, n: string) => {
      const next = tokens.get(n);
      if (next === undefined || seen.has(n)) return whole;
      seen.add(n);
      const out = follow(next);
      seen.delete(n);
      return out;
    });
  return follow(tokens.get(name) ?? `var(${name})`);
}
