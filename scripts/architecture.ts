/**
 * `mise run lint:arch`: 構成の決まり（docs/ARCHITECTURE.md）を守っているか確かめる。
 *
 * ファイルの中身ではなく、ファイルどうしの関係を見る: ブラウザーで動くコードにサーバー側が混ざっていないか、
 * import が輪になっていないか、層やパッケージの境界を逆向きに越えていないか、1 つのフォルダにファイルが
 * 溜まっていないか。`bun lint` は 1 ファイルずつ見るので、ここは自前で import を辿る。
 */
import {
  BROWSER,
  BUDGETS,
  CYCLES,
  FILES,
  FORBIDDEN,
  LAYERS,
  PLACES,
  TEST_BUDGETS,
} from './architecture/boundaries';
import { readGraph } from './architecture/graph';
import {
  browserProblems,
  budgetProblems,
  cycleProblems,
  forbiddenProblems,
  layerProblems,
  placeProblems,
} from './architecture/rules';

const root = process.cwd();
const graph = await readGraph(root, FILES);
const all = await Array.fromAsync(new Bun.Glob('src/**/*').scan({ cwd: root }));
// 波かっこの中に / がある glob は使わない（Bun 1.5.0 の scan は、黙って何も返さない）
const tests = await Array.fromAsync(new Bun.Glob('tests/**/*').scan({ cwd: root }));
for (const [base, files] of Object.entries({ src: all, tests })) {
  if (files.length === 0) throw new Error(`${base}/ のファイルが 1 つも見つからない`);
}

const problems = [
  ...browserProblems(graph, BROWSER),
  ...cycleProblems(graph, CYCLES),
  ...forbiddenProblems(graph, FORBIDDEN),
  ...layerProblems(graph, LAYERS),
  ...budgetProblems(all, BUDGETS),
  ...placeProblems(tests, PLACES),
  ...budgetProblems(
    tests.filter((file) => !file.startsWith('tests/fixtures/')),
    TEST_BUDGETS,
  ),
];

for (const { rule, message } of problems) console.error(`✗ ${rule}: ${message}\n`);
if (problems.length > 0) {
  console.error(
    `構成の決まりに合わない所が ${String(problems.length)} 件。決まりは docs/ARCHITECTURE.md`,
  );
  process.exit(1);
}
console.log(
  `構成の決まり: ${String(graph.size)} ファイルと、試験の ${String(tests.length)} ファイルの置き場所を確かめた`,
);
