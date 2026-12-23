/**
 * リポジトリのコードが何を import しているかを読む（`mise run lint:arch` の土台）。
 *
 * 見るのは実行時に残る import だけ。`import type` と型だけの import は Bun のトランスパイラーが落とすので、
 * 型のためだけの行き来は数えない。指定子は Bun が解決するので、`#internal/*` などの別名（package.json の
 * imports）もワークスペースのパッケージ名も、行き先のファイルになる。
 */
import { dirname, extname, isAbsolute, join, relative, sep } from 'node:path';

/** リポジトリの中のファイルへの import */
type Edge = {
  /** 行き先。リポジトリの根からの相対パス（`/` 区切り） */
  to: string;
  /** 書いてあった指定子 */
  spec: string;
  /** `import()`（実行時に読む。循環には数えない） */
  dynamic: boolean;
};

type Module = {
  edges: Edge[];
  /** リポジトリの外への import（`node:fs`・`bun`・`react` など） */
  externals: string[];
  /** `Bun.file` などの Bun の API を使っている */
  usesBun: boolean;
};

/** ファイル（根からの相対パス）→ そのファイルの import */
export type Graph = Map<string, Module>;

const CODE = /\.(?:[cm]?[jt]sx?)$/u;
/** `typeof Bun` で確かめるだけの所は数えない。`Bun.` と書いて API を呼ぶ所を数える */
const BUN_API = /(?<![\w$.])Bun\.[a-zA-Z$]/u;

function loaderOf(file: string): 'ts' | 'tsx' | 'js' | 'jsx' {
  const ext = extname(file);
  if (ext.endsWith('tsx')) return 'tsx';
  if (ext.endsWith('ts')) return 'ts';
  return ext.endsWith('jsx') ? 'jsx' : 'js';
}

const transpilers = new Map<string, Bun.Transpiler>();
function transpilerFor(file: string): Bun.Transpiler {
  const loader = loaderOf(file);
  let found = transpilers.get(loader);
  if (found === undefined) {
    found = new Bun.Transpiler({ loader });
    transpilers.set(loader, found);
  }
  return found;
}

function inRepo(root: string, path: string): string | undefined {
  if (!isAbsolute(path)) return undefined;
  const rel = relative(root, path);
  if (rel.startsWith('..') || rel.split(sep).includes('node_modules')) return undefined;
  return rel.split(sep).join('/');
}

async function resolveIn(root: string, spec: string, from: string): Promise<string | undefined> {
  try {
    return inRepo(root, await Bun.resolve(spec, from));
  } catch {
    // 入っていない任意の依存や、ビルドのときだけある名前
    return undefined;
  }
}

async function readModule(root: string, file: string, code: string): Promise<Module> {
  const transpiler = transpilerFor(file);
  // JSX の変換が足す実行時（react/jsx-dev-runtime など）は、書いた import ではない
  const imports = transpiler
    .scan(code)
    .imports.filter((i) => i.kind === 'import-statement' || i.kind === 'dynamic-import');
  const from = dirname(join(root, file));
  const targets = await Promise.all(imports.map((i) => resolveIn(root, i.path, from)));
  const edges: Edge[] = [];
  const externals: string[] = [];
  for (const [at, { path: spec, kind }] of imports.entries()) {
    const to = targets[at];
    if (to === undefined) externals.push(spec);
    else edges.push({ to, spec, dynamic: kind === 'dynamic-import' });
  }
  // コメントの中の `Bun.` を数えないよう、変換した後（コメントが落ちる）で見る
  return { edges, externals, usesBun: BUN_API.test(await transpiler.transform(code)) };
}

/** `root` の下で `patterns`（glob）に合うコードの import を読む */
export async function readGraph(root: string, patterns: string[]): Promise<Graph> {
  const files = new Set<string>();
  await Promise.all(
    patterns.map(async (pattern) => {
      for await (const file of new Bun.Glob(pattern).scan({ cwd: root })) {
        if (CODE.test(file) && !file.split('/').includes('node_modules')) files.add(file);
      }
    }),
  );
  const graph: Graph = new Map();
  await Promise.all(
    [...files].toSorted().map(async (file) => {
      graph.set(file, await readModule(root, file, await Bun.file(join(root, file)).text()));
    }),
  );
  return new Map([...graph].toSorted(([a], [b]) => a.localeCompare(b)));
}
