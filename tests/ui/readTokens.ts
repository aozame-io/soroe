/**
 * vendor/ui/tokens.css（Najimu のトークン。名前だけ `--soroe-*` に替えたもの）を読む。
 * 読みやすさ（文字の大きさや明るさの差）は Najimu の試験が守る。ここの試験は、Soroe が同じ値を書いている所と比べる。
 */
import { join } from 'node:path';

const DECLARATION = /(?<name>--[\w-]+)\s*:\s*(?<value>[^;]+)(?:;|$)/gu;
const BLOCK = /(?<selectors>[^{}]+)\{(?<body>[^{}]*)\}/gu;
/** `@media` の中。指で触る画面の大きさなど */
const MEDIA = /@media ?(?<query>[^{]+)\{(?<rules>(?:[^{}]+\{[^{}]*\})*)\s*\}/gu;

export type Tokens = ReadonlyMap<string, string>;
export type Theme = 'light' | 'white' | 'dark';

const OFF_WHITE = ':root:where(:not([data-soroe-light="white"]))';
const SELECTORS: Record<Theme, string[]> = {
  light: [
    ':root',
    OFF_WHITE,
    ':where(:root:not([data-soroe-light="white"])):not([data-soroe-theme])',
  ],
  white: [':root'],
  // 引用符の付くほうは palette.css（書いたまま足す）、付かないほうは Najimu（縮めてある）
  dark: [
    ':root',
    '[data-soroe-theme]',
    OFF_WHITE,
    '[data-soroe-theme=dark]',
    '[data-soroe-theme="dark"]',
  ],
};

const css = await Bun.file(join(import.meta.dir, '../../vendor/ui/tokens.css')).text();

function read(rules: string, wanted: readonly string[]): Tokens {
  const blocks = Array.from(rules.matchAll(BLOCK), ({ groups }) => ({
    selectors: (groups?.['selectors'] ?? '').split(',').map((x) => x.trim()),
    body: groups?.['body'] ?? '',
  }));
  return new Map(
    blocks
      .filter(({ selectors }) => wanted.some((one) => selectors.includes(one)))
      .flatMap(({ body }) =>
        Array.from(body.matchAll(DECLARATION), ({ groups }): [string, string] => [
          groups?.['name'] ?? '',
          (groups?.['value'] ?? '').trim(),
        ]),
      ),
  );
}

/** ダークは `@media not print` の中にある（紙にはライトで刷る）。画面で効くので、外にあるものとして読む */
const outside = css.replaceAll(MEDIA, (_, query: string, rules: string) =>
  query.trim() === 'not print' ? rules : '',
);

/** そのテーマで効く値。ダークは :root（ライト）に重ねる。`light` はオフホワイト、`white` は設定で選べる白 */
export const tokensOf = (theme: Theme): Tokens => read(outside, SELECTORS[theme]);

/** 指で触る画面で、ふつうの値と替わるもの */
export function touchTokens(): Tokens {
  // Najimu のもののうしろに Soroe の大きさ（scripts/vendor/sizes.css）があり、あとのものが勝つ
  const rules = Array.from(css.matchAll(MEDIA), ({ groups }) => groups).findLast(
    (groups) => groups?.['query']?.replaceAll(/\s/gu, '') === '(pointer:coarse)',
  );
  return read(rules?.['rules'] ?? '', [':root']);
}

/** var(--…) を値までたどる。無い名前はそのまま残る */
export function resolveToken(tokens: Tokens, name: string): string {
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
