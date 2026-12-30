/**
 * Soroe のソースだけに当てる lint の決まり（.oxlintrc.json の `jsPlugins`）。外から来たデータを、必ずモデルで
 * 確かめさせる。考え方と書き方は docs/DATA.md。
 *
 * - `outside-data/read-with-model`: `JSON.parse`・`.json()`・`Bun.TOML.parse` を直に呼ばない。`src/shared/model/read.ts` の関数を使う
 * - `outside-data/named-values`: Valibot の `string`・`number` を直に使わない。`src/shared/model/text.ts` の `text` などで、
 *   ブランドと最小・最大を付ける
 *
 * 前からある違反の数は `oxlint-suppressions.json` にある。減らすだけで、増やさない。
 */
type Node = {
  type: string;
  name?: string;
  computed?: boolean;
  callee?: Node;
  object?: Node;
  property?: Node;
  imported?: Node;
  source?: { value?: unknown };
  specifiers?: Node[];
  arguments?: Node[];
};
type Context = { report: (problem: { node: Node; message: string }) => void };
type Rule = { create: (context: Context) => Record<string, (node: Node) => void> };

/** `Bun.TOML.parse` → `['Bun', 'TOML', 'parse']`。名前で書かれていない所は空文字 */
function path(node: Node | undefined): string[] {
  if (node?.type === 'MemberExpression')
    return [...path(node.object), node.computed === true ? '' : (node.property?.name ?? '')];
  return [node?.name ?? ''];
}

const readWithModel: Rule = {
  create: (context) => ({
    CallExpression(node) {
      const names = path(node.callee);
      const called = names.join('.');
      const parses = called === 'JSON.parse' || called === 'Bun.TOML.parse';
      // `Response.json(body)` は作る側。引数の無い `res.json()` だけが読む側
      const reads =
        names.length > 1 && names.at(-1) === 'json' && (node.arguments ?? []).length === 0;
      if (parses || reads)
        context.report({
          node,
          message:
            '外から来たデータは、モデルで確かめてから使う。`src/shared/model/read.ts` の readJson・readBody・read を使う（docs/DATA.md）',
        });
    },
  }),
};

/** `src/` は同梱した写しから、`packages/` は npm のものから読む */
const SOURCES = new Set<unknown>(['#vendor/valibot.js', 'valibot']);

const namedValues: Rule = {
  create: (context) => ({
    ImportDeclaration(node) {
      if (!SOURCES.has(node.source?.value)) return;
      node.specifiers
        ?.filter((s) => s.imported?.name === 'string' || s.imported?.name === 'number')
        .forEach((specifier) => {
          context.report({
            node: specifier,
            message:
              '文字列と数には、ブランドと最小・最大を付ける。`src/shared/model/text.ts` の text・shownText・amount を使う。決まった値なら literal か picklist（docs/DATA.md）',
          });
        });
    },
  }),
};

export default {
  meta: { name: 'outside-data' },
  rules: { 'read-with-model': readWithModel, 'named-values': namedValues },
};
