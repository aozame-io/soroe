/**
 * `mise run lint:arch`: 構成の決まり（docs/ARCHITECTURE.md）を守っているか確かめる。
 *
 * ファイルの中身ではなく、ファイルどうしの関係を見る: ブラウザーで動くコードにサーバー側が混ざっていないか、
 * import が輪になっていないか、層やパッケージの境界を逆向きに越えていないか、1 つのフォルダにファイルが
 * 溜まっていないか。`bun lint` は 1 ファイルずつ見るので、ここは自前で import を辿る。
 */
import { BROWSER, BUDGETS, CYCLES, FILES, FOLDERS, FORBIDDEN } from './architecture/boundaries';
import { readGraph } from './architecture/graph';
import {
  browserProblems,
  budgetProblems,
  cycleProblems,
  folderProblems,
  forbiddenProblems,
} from './architecture/rules';

const root = process.cwd();
const graph = await readGraph(root, FILES);
const all = await Array.fromAsync(new Bun.Glob('src/**/*').scan({ cwd: root }));

const problems = [
  ...browserProblems(graph, BROWSER),
  ...cycleProblems(graph, CYCLES),
  ...forbiddenProblems(graph, FORBIDDEN),
  ...folderProblems(graph, FOLDERS),
  ...budgetProblems(all, BUDGETS),
];

for (const { rule, message } of problems) console.error(`✗ ${rule}: ${message}\n`);
if (problems.length > 0) {
  console.error(
    `構成の決まりに合わない所が ${String(problems.length)} 件。決まりは docs/ARCHITECTURE.md`,
  );
  process.exit(1);
}
console.log(`構成の決まり: ${String(graph.size)} ファイルを確かめた`);
