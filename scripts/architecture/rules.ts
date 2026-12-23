/**
 * 構成の決まり（docs/ARCHITECTURE.md）を import のグラフで確かめる（`mise run lint:arch`）。
 *
 * どの決まりも「いま破っている所」を `known` に書いて凍らせてある。新しく破ると落ち、直したのに `known` に
 * 残っていても落ちる（直した分だけ一覧が短くなり、戻らない）。決まりの中身は scripts/architecture/boundaries.ts。
 */
import type { Graph } from './graph';

export type Problem = { rule: string; message: string };

/** import を禁じる向き。`from` のファイルは `to` のファイルを import しない */
export type Forbidden = {
  name: string;
  why: string;
  from: string[];
  /** `from` から外すファイル */
  exceptFrom?: string[];
  to: string[];
  /** `to` から外すファイル（ここからなら読んでよい、という入口） */
  exceptTo?: string[];
  /** `from` のうち、Node や Bun の API を使うファイルだけを見る */
  fromServer?: boolean;
  /** この形の指定子なら通す（公開の入口や別名から読むのはよい、というとき） */
  allowSpec?: RegExp;
  /** いま破っている所（`a.ts -> b.ts`） */
  known: string[];
};

const matchers = new Map<string, Bun.Glob>();
function matches(file: string, patterns: string[]): boolean {
  return patterns.some((pattern) => {
    let glob = matchers.get(pattern);
    if (glob === undefined) {
      glob = new Bun.Glob(pattern);
      matchers.set(pattern, glob);
    }
    return glob.match(file);
  });
}

/** Node か Bun でしか動かない（`node:*`・`bun`・`Bun.*` を使う） */
function isServer(graph: Graph, file: string): boolean {
  const module = graph.get(file);
  if (module === undefined) return false;
  return module.usesBun || module.externals.some((spec) => /^(?:node:|bun:|bun$)/u.test(spec));
}

/** `known` と照らす。新しく破った所と、もう破っていないのに残っている `known` を返す */
function againstKnown(rule: string, why: string, found: string[], known: string[]): Problem[] {
  const allowed = new Set(known);
  const seen = new Set(found);
  return [
    ...[...seen]
      .filter((item) => !allowed.has(item))
      .map((item) => ({ rule, message: `${item}\n    ${why}` })),
    ...known
      .filter((item) => !seen.has(item))
      .map((item) => ({
        rule,
        message: `${item}\n    もう破っていない。scripts/architecture/boundaries.ts の known から消す`,
      })),
  ];
}

/** ブラウザーで動く入口（`roots`）から辿れるファイルは、Node や Bun の API を使わない */
export function browserProblems(
  graph: Graph,
  browser: { roots: string[]; known: string[] },
): Problem[] {
  const cameFrom = new Map<string, string | undefined>();
  const queue = [...graph.keys()].filter((file) => matches(file, browser.roots));
  for (const root of queue) cameFrom.set(root, undefined);
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    for (const { to } of graph.get(file)?.edges ?? []) {
      if (cameFrom.has(to)) continue;
      cameFrom.set(to, file);
      queue.push(to);
    }
  }
  const found = [...cameFrom.keys()]
    .filter((file) => isServer(graph, file))
    .map((file) => {
      const chain = [file];
      for (let at = cameFrom.get(file); at !== undefined; at = cameFrom.get(at)) chain.push(at);
      return chain.join(' <- ');
    });
  return againstKnown(
    'browser',
    'ブラウザーで動くコードから辿れるファイルは、node:*・bun・Bun.* を使わない。サーバー側の処理は別のファイルに分ける',
    found,
    browser.known,
  );
}

export function forbiddenProblems(graph: Graph, rules: Forbidden[]): Problem[] {
  return rules.flatMap((rule) => {
    const found: string[] = [];
    for (const [file, module] of graph) {
      if (!matches(file, rule.from) || matches(file, rule.exceptFrom ?? [])) continue;
      if (rule.fromServer === true && !isServer(graph, file)) continue;
      for (const { to, spec } of module.edges) {
        const isEntry = matches(to, rule.exceptTo ?? []) || rule.allowSpec?.test(spec) === true;
        if (matches(to, rule.to) && !isEntry) found.push(`${file} -> ${to}`);
      }
    }
    return againstKnown(rule.name, rule.why, found, rule.known);
  });
}

/** 強連結成分（2 つ以上の点が互いに辿れるまとまり）。Tarjan の方法 */
function cyclesOf(nodes: string[], next: (node: string) => string[]): string[][] {
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  const found: string[][] = [];
  const visit = (node: string): void => {
    index.set(node, index.size);
    low.set(node, index.size - 1);
    stack.push(node);
    onStack.add(node);
    for (const to of next(node)) {
      if (!index.has(to)) {
        visit(to);
        low.set(node, Math.min(low.get(node) ?? 0, low.get(to) ?? 0));
      } else if (onStack.has(to)) {
        low.set(node, Math.min(low.get(node) ?? 0, index.get(to) ?? 0));
      }
    }
    if (low.get(node) !== index.get(node)) return;
    const group: string[] = [];
    for (let top = stack.pop(); top !== undefined; top = stack.pop()) {
      onStack.delete(top);
      group.push(top);
      if (top === node) break;
    }
    if (group.length > 1) found.push(group.toSorted());
  };
  for (const node of nodes) if (!index.has(node)) visit(node);
  return found;
}

/** ファイルどうしが import で輪にならない（`import()` と型だけの import は数えない） */
export function cycleProblems(graph: Graph, known: string[]): Problem[] {
  const skipped = new Set(known);
  const used = new Set<string>();
  const next = (file: string): string[] =>
    (graph.get(file)?.edges ?? [])
      .filter((edge) => {
        if (edge.dynamic || !graph.has(edge.to)) return false;
        const key = `${file} -> ${edge.to}`;
        if (!skipped.has(key)) return true;
        used.add(key);
        return false;
      })
      .map((edge) => edge.to);
  const cycles = cyclesOf([...graph.keys()], next).map((group) => group.join(' ⇄ '));
  return againstKnown(
    'cycles',
    'import が輪になっている。両方が使うものを 3 つ目のファイルに出す',
    [...cycles, ...used],
    known,
  );
}

export type Layers = {
  base: string;
  /** 中のフォルダも 1 つの層として数えるフォルダ（`client` なら `client/manager` も層になる） */
  nested: string[];
  /** 下の層から順に。フォルダは、自分より前に書いたフォルダだけを import する */
  order: string[];
  /** いま上の層を読んでいる所（`下の層 -> 上の層`） */
  known: string[];
  /** どの層からも読める、層どうしの約束のファイル（アドオンの `shared.ts`） */
  shared?: string[];
  /** 別のプロセスやプラグインとして起こす入口のファイル。上の層を読める（誰からも import されないこと） */
  entries?: string[];
};

/** `base` の下のファイルが入っている層。`base` に直に置いたファイルは層に入れない（どこからでも読める） */
function layerOf(file: string, layers: Layers): string | undefined {
  if (!file.startsWith(`${layers.base}/`)) return undefined;
  const [first = '', second, third] = file.slice(layers.base.length + 1).split('/');
  if (second === undefined) return undefined;
  return layers.nested.includes(first) && third !== undefined ? `${first}/${second}` : first;
}

/** 層の向き。`order` で後ろのフォルダを、前のフォルダが import しない */
export function layerProblems(graph: Graph, layers: Layers): Problem[] {
  const rank = new Map(layers.order.map((name, at) => [name, at]));
  const used = new Set<string>();
  const upward = new Map<string, string[]>();
  const [shared, entries] = [layers.shared ?? [], layers.entries ?? []];
  const imported = new Set<string>();
  for (const [file, module] of graph) {
    for (const edge of module.edges) imported.add(edge.to);
    const from = layerOf(file, layers);
    if (from === undefined) continue;
    used.add(from);
    if (matches(file, entries)) continue;
    for (const edge of module.edges) {
      const to = layerOf(edge.to, layers);
      if (to === undefined || to === from || edge.dynamic || !graph.has(edge.to)) continue;
      if (matches(edge.to, shared)) continue;
      const [low, high] = [rank.get(from), rank.get(to)];
      // 並びに無いフォルダは、下で「並びに無い」と出す
      if (low === undefined || high === undefined || low > high) continue;
      upward.set(`${from} -> ${to}`, [
        ...(upward.get(`${from} -> ${to}`) ?? []),
        `${file} -> ${edge.to}`,
      ]);
    }
  }
  const allowed = new Set(layers.known);
  const where = `scripts/architecture/boundaries.ts の LAYERS`;
  return [
    ...[...used]
      .filter((name) => !rank.has(name))
      .map(
        (name) =>
          `${layers.base}/${name}/ が層の並びに無い\n    ${where}.order の、読む相手より後ろ・読まれる相手より前に足す`,
      ),
    ...layers.order
      .filter((name) => !used.has(name))
      .map((name) => `${layers.base}/${name}/ はもう無い\n    ${where}.order から消す`),
    ...[...upward]
      .filter(([pair]) => !allowed.has(pair))
      .map(
        ([pair, edges]) =>
          `${pair}（${edges.slice(0, 3).join('、')}${edges.length > 3 ? ` ほか ${String(edges.length - 3)} 件` : ''}）\n    下の層が上の層を読んでいる。読まれる部品を下の層へ移すか、上の層から渡す。層の並びは ${where}.order`,
      ),
    ...layers.known
      .filter((pair) => !upward.has(pair))
      .map((pair) => `${pair}\n    もう破っていない。${where}.known から消す`),
    ...entries
      .filter((file) => !graph.has(file))
      .map((file) => `${file} はもう無い\n    ${where}.entries から消す`),
    ...entries
      .filter((file) => imported.has(file))
      .map(
        (file) =>
          `${file} は入口なのに import されている\n    入口は誰からも import しない。読まれる部品は別のファイルに分ける`,
      ),
  ].map((message) => ({ rule: 'layers', message }));
}

/** 置いてはいけない場所にあるファイル（`files` は glob、`why` は置き場所の決まり） */
export function placeProblems(
  files: string[],
  places: { files: string[]; why: string }[],
): Problem[] {
  return places.flatMap((place) =>
    files
      .filter((file) => matches(file, place.files))
      .map((file) => ({ rule: 'places', message: `${file}\n    ${place.why}` })),
  );
}

/** 1 つのフォルダに直に置くファイルの数の上限 */
export function budgetProblems(
  files: string[],
  budgets: { base: string[]; max: number; over: Record<string, number> },
): Problem[] {
  const counts = new Map<string, number>();
  for (const file of files) {
    const dir = file.slice(0, Math.max(file.lastIndexOf('/'), 0));
    if (matches(dir, budgets.base)) counts.set(dir, (counts.get(dir) ?? 0) + 1);
  }
  const problems: Problem[] = [];
  for (const [dir, count] of counts) {
    const limit = budgets.over[dir] ?? budgets.max;
    if (count > limit) {
      problems.push({
        rule: 'budgets',
        message: `${dir}/ に ${String(count)} ファイル（上限 ${String(limit)}）\n    話題ごとのフォルダに入れる。置き場所は docs/ARCHITECTURE.md`,
      });
    }
  }
  for (const [dir, limit] of Object.entries(budgets.over)) {
    if ((counts.get(dir) ?? 0) <= budgets.max) {
      problems.push({
        rule: 'budgets',
        message: `${dir}/ はもう ${String(budgets.max)} ファイル以下（上限 ${String(limit)} は要らない）\n    scripts/architecture/boundaries.ts の over から消す`,
      });
    }
  }
  return problems;
}
