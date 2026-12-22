/**
 * Soroe の画面の CSS を、デザインシステム（packages/ui）の決まりに縛る Stylelint のルール。
 * どこに効かせるかは stylelint.config.ts の overrides。決まりの説明はカタログ（packages/ui/docs/Rules.mdx）。
 *
 *   soroe/token-values   色・文字・余白・角丸・影・重なり順・動きの長さを、値で直に書かせない
 *   soroe/known-tokens   無いトークンと、元の値（--soroe-base-*）を使わせない。トークンを上書きさせない
 *   soroe/modules-only   ふつうの CSS と :global を書かせない（Storybook の sb-unstyled を避けるときだけは通す）
 */
/* oxlint-disable node/no-sync -- Stylelint が設定を読むときに 1 回だけ */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Node, Root } from 'postcss';
import stylelint, { type PostcssResult, type Rule } from 'stylelint';

const TOKENS = join(import.meta.dir, '../../packages/ui/src/tokens');
const DECLARED = /^\s*(?<name>--soroe-[\w-]+)\s*:/gmu;
const names = (file: string): Set<string> =>
  new Set(
    [...readFileSync(join(TOKENS, file), 'utf8').matchAll(DECLARED)].map(
      (m) => m.groups?.['name'] ?? '',
    ),
  );
const purpose = names('purpose.css');

const LENGTH = String.raw`-?(?:\d*\.)?\d+(?:px|r?em|ch|ex|pt|vw|vh)`;
const TIME = String.raw`(?:\d*\.)?\d+m?s\b`;
const NUMBER = String.raw`(?<![\w.-])-?(?:\d*\.)?\d+(?![\w.%])`;
const COLOR = String.raw`#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|\b(?:white|black|red|green|blue|gr[ae]y|orange|yellow|purple|pink|brown|silver|gold)\b`;

/** プロパティ → 直に書いてはいけない値。`1px` は線の太さと、その分のずらしにだけ使えるので余白でも通す */
const LIMITS: { prop: RegExp; raw: string; use: string; except?: RegExp }[] = [
  {
    prop: /^font-size$/u,
    raw: `${LENGTH}|\\b(?:x{0,3}-?(?:small|large)|medium|smaller|larger)\\b`,
    use: '--soroe-text-*',
  },
  {
    prop: /^font$/u,
    raw: `${LENGTH}|\\b(?:bold|[1-9]00)\\b`,
    use: '--soroe-text-*・--soroe-weight-*・--soroe-font',
  },
  {
    prop: /^font-weight$/u,
    raw: String.raw`\d+|\b(?:bold|bolder|lighter|normal)\b`,
    use: '--soroe-weight-*',
  },
  {
    prop: /^font-family$/u,
    raw: String.raw`["']|\b(?:serif|sans-serif|monospace|system-ui)\b`,
    use: '--soroe-font・--soroe-font-mono',
  },
  {
    prop: /^(?:padding|margin|gap|row-gap|column-gap|scroll-margin|scroll-padding)(?:-.+)?$/u,
    raw: LENGTH,
    use: '--soroe-space-*',
    except: /^-?1px$/u,
  },
  { prop: /^border(?:-.+)?-radius$/u, raw: LENGTH, use: '--soroe-radius-*' },
  { prop: /^z-index$/u, raw: NUMBER, use: '--soroe-layer-*' },
  { prop: /^(?:transition|animation)(?:-duration|-delay)?$/u, raw: TIME, use: '--soroe-motion-*' },
];
const COLORS = new RegExp(COLOR, 'giu');

type Report = (node: Node, message: string) => void;

function rule(ruleName: string, check: (root: Root, report: Report) => void): stylelint.Plugin {
  const run: Rule = (primary: unknown) => (root: Root, result: PostcssResult) => {
    if (primary !== true) return;
    check(root, (node, message) => {
      stylelint.utils.report({ ruleName, result, node, message: `${message} (${ruleName})` });
    });
  };
  run.ruleName = ruleName;
  run.messages = {};
  run.meta = { url: 'packages/ui/docs/Rules.mdx' };
  return stylelint.createPlugin(ruleName, run);
}

/** var(--x) は、トークンの名前だけを残して外す（名前の中の数字を値と取り違えない） */
const withoutVars = (value: string): string => value.replaceAll(/var\(\s*--[\w-]+/gu, 'var(');

const tokenValues = rule('soroe/token-values', (root, report) => {
  root.walkDecls((decl) => {
    // トークンに無い変数（部品の中だけの --dot など）にも色は書かせない
    const value = withoutVars(decl.value);
    for (const [found] of value.matchAll(COLORS))
      report(decl, `色「${found}」を直に書かない。--soroe-* の色のトークンを使う`);
    for (const { prop, raw, use, except } of LIMITS) {
      if (!prop.test(decl.prop)) continue;
      for (const [found] of value.matchAll(new RegExp(raw, 'giu')))
        if (except?.test(found) !== true && !/^-?0(?:px|s)?$/u.test(found))
          report(decl, `${decl.prop} に「${found}」を直に書かない。${use} を使う`);
    }
    if (
      decl.prop === 'box-shadow' &&
      /\d+px\s+[1-9]\d*px|[1-9]\d*px\s+\d+px\s+\d+px\s+var/u.test(value) &&
      !/^inset\b|^0 0 0 \d+px/u.test(value)
    )
      report(decl, '影を直に書かない。--soroe-shadow-* を使う');
  });
});

const knownTokens = rule('soroe/known-tokens', (root, report) => {
  root.walkDecls((decl) => {
    if (
      decl.prop.startsWith('--soroe-') &&
      (purpose.has(decl.prop) || decl.prop.startsWith('--soroe-base-'))
    )
      report(
        decl,
        `トークン ${decl.prop} をここで上書きしない。値は packages/ui/src/tokens/ で決める`,
      );
    for (const m of decl.value.matchAll(/--soroe-[\w-]+/gu)) {
      const [name] = m;
      if (name.startsWith('--soroe-base-'))
        report(decl, `元の値 ${name} を直に使わない。使い道のトークン（tokens/purpose.css）を使う`);
      else if (!purpose.has(name)) report(decl, `トークン ${name} は無い`);
    }
  });
});

const modulesOnly = rule('soroe/modules-only', (root, report) => {
  const file = root.source?.input.file ?? '';
  const { first } = root;
  if (!file.endsWith('.module.css') && first !== undefined)
    report(first, 'スタイルは CSS Modules（*.module.css）に書く');
  // 利用者が「ここは Docs の見た目を当てない」と書くクラス。Storybook と同じ名前で、ハッシュを付けられない
  root.walkRules((node) => {
    if (/:global\b/u.test(node.selector.replaceAll(':global(.sb-unstyled *)', '')))
      report(node, ':global を使わない。部品に引数かクラスを足す');
  });
});

export default [tokenValues, knownTokens, modulesOnly];
