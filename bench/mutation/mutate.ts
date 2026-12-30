/**
 * Mutation sample: how many small bugs planted in a source file do the unit tests catch?
 *
 * For each file given, it finds the operators and literals that a typo would change (`===` ↔ `!==`,
 * `<` ↔ `<=`, `&&` ↔ `||`, `??` → `&&`, true ↔ false, a dropped `!`, an `if` forced either way,
 * a dropped call, `return x` → `return undefined`, a string emptied, a number off by one), picks
 * `MAX` of them at random (fixed seed, so reruns pick the same ones), writes each into the file in
 * turn and runs the test files that import it (directly or through other src files) with
 * `bun test --bail`. Of those, only the ones that execute the changed line are run: the first time,
 * each test file runs once with coverage (kept under $WORK until a file in one of `DIRS` changes).
 * Coverage doesn't see other processes, so tests that start one (the CLI, Chrome) are always run too,
 * last. A mutant the tests still pass on "survived": either a gap in the tests or a
 * change that makes no difference (a cache size, a fast path). Read the survivors, not the score.
 *
 * The file is changed **in place** and put back after each mutant (also on Ctrl+C), so don't edit
 * the checkout while it runs. Results go to results/<file>.json.
 *
 *   bun bench/mutation/mutate.ts src/shared/csf/csf.ts src/shared/csf/storySort.ts   # given files
 *   bun bench/mutation/mutate.ts src/ui/manager/ui.ts           # a screen of the catalog
 *   MAX=40 bun bench/mutation/mutate.ts src/server/visual/png.ts              # more mutants per file (default 25)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { parseSync, type Node } from 'oxc-parser';

import packageJson from '../../package.json';
import addonA11y from '../../packages/addon-a11y/package.json';
import addonBaseline from '../../packages/addon-baseline/package.json';
import addonCompose from '../../packages/addon-compose/package.json';
import addonFlow from '../../packages/addon-flow/package.json';
import addonMdx from '../../packages/addon-mdx/package.json';
import addonSemanticSearch from '../../packages/addon-semantic-search/package.json';
import addonSlides from '../../packages/addon-slides/package.json';

const WORK = process.env['WORK'] ?? '/tmp/soroe-mutation';

const ROOT = resolve(import.meta.dir, '../..');
const OUT = join(import.meta.dir, 'results');
const MAX = Number(process.env['MAX'] ?? 25);
// The slowest file (about a minute) is left out unless the module is its subject
const SLOW = new Set(['tests/runner/runner.test.ts']);

type Mutant = { start: number; end: number; text: string; desc: string; line: number };

const SWAPS = new Map<string, string>([
  ['===', '!=='],
  ['!==', '==='],
  ['<', '<='],
  ['<=', '<'],
  ['>', '>='],
  ['>=', '>'],
  ['&&', '||'],
  ['||', '&&'],
  ['-', '+'],
  ['??', '&&'],
]);
/** Expressions with a type in them: the others whose name starts with `TS` are types alone. */
const TYPED = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression']);
/** Where a string is a name, or what a test looks for in a call. */
const NAMING = new Set([
  'Property',
  'MemberExpression',
  'CallExpression',
  'ImportExpression',
  'SwitchCase',
]);
const COUNTING = new Set([
  'BinaryExpression',
  'LogicalExpression',
  'AssignmentExpression',
  'ReturnStatement',
]);

/** `a()` and `a?.()` */
const isCall = (n: Node): boolean =>
  n.type === 'CallExpression' || (n.type === 'ChainExpression' && isCall(n.expression));

const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && 'type' in value;

/** Nothing to change below: types, and the paths of imports and of `export … from`. */
const isUnchanged = (node: Node): boolean =>
  (node.type.startsWith('TS') && !TYPED.has(node.type)) ||
  node.type === 'ImportDeclaration' ||
  node.type === 'ExportAllDeclaration' ||
  (node.type === 'ExportNamedDeclaration' && node.declaration === null);

function mutantsOf(file: string, code: string): Mutant[] {
  const { program, errors } = parseSync(file, code);
  if (errors[0] !== undefined) throw new Error(`${file}: ${errors[0].message}`);
  const out: Mutant[] = [];
  const add = (
    { start, end }: { start: number; end: number },
    text: string,
    desc: string,
  ): void => {
    out.push({ start, end, text, desc, line: code.slice(0, start).split('\n').length });
  };
  const textOf = ({ start, end }: Node): string => code.slice(start, end);
  const visit = (n: Node, parent: string): void => {
    if (isUnchanged(n)) return;
    switch (n.type) {
      case 'BinaryExpression':
      case 'LogicalExpression': {
        const to = SWAPS.get(n.operator);
        const start = code.indexOf(n.operator, n.left.end);
        if (to !== undefined)
          add({ start, end: start + n.operator.length }, to, `${n.operator} → ${to}`);
        break;
      }
      case 'UnaryExpression':
        if (n.operator === '!') add(n, textOf(n.argument), 'drop !');
        break;
      case 'IfStatement':
        add(n.test, 'true', 'if (…) → if (true)');
        add(n.test, 'false', 'if (…) → if (false)');
        break;
      case 'ConditionalExpression':
        add(n.test, 'true', '… ? : → true ? :');
        add(n.test, 'false', '… ? : → false ? :');
        break;
      case 'ExpressionStatement':
        if (isCall(n.expression)) add(n, ';', 'drop call');
        break;
      case 'ReturnStatement':
        if (n.argument !== null && n.argument.type !== 'Identifier')
          add(n, 'return undefined as never;', 'return … → return undefined');
        break;
      case 'Literal':
        if (typeof n.value === 'boolean')
          add(n, String(!n.value), `${String(n.value)} → ${String(!n.value)}`);
        if (typeof n.value === 'string' && n.value !== '' && !NAMING.has(parent))
          add(n, "''", `${textOf(n).slice(0, 30)} → ''`);
        if (typeof n.value === 'number' && COUNTING.has(parent))
          add(n, String(n.value + 1), `${n.value} → ${n.value + 1}`);
        break;
      default:
    }
    // In `'a b'.split(' ')` the text before the dot is no name, in `words['a']` it is
    const type = n.type === 'MemberExpression' && !n.computed ? '' : n.type;
    // The fields stand in the order of the code
    Object.values(n)
      .flat()
      .filter(isNode)
      .forEach((child) => {
        visit(child, type);
      });
  };
  visit(program, '');
  return out;
}

/** Where code and its tests are: the catalog and its addon packages. */
const DIRS = [
  'src',
  'tests',
  'packages/addon-a11y',
  'packages/addon-baseline',
  'packages/addon-compose',
  'packages/addon-flow',
  'packages/addon-semantic-search',
  'packages/addon-slides',
  'packages/addon-mdx',
];
const filesIn = (glob: string): string[] =>
  DIRS.flatMap((d) => [...new Bun.Glob(`${d}/${glob}`).scanSync(ROOT)]).filter(
    (f) => !f.includes('node_modules/'),
  );

/** One entry of `exports`: a path, or one path per condition (`{ bun, default }`). */
type Exported = string | Record<string, string>;

/**
 * `exports` of a package here as `imports` entries: `./preview` → `@soroe/addon-a11y/preview`. Of an
 * entry with conditions, the file that Bun loads (the tests run in Bun).
 */
const exportsOf = (
  name: string,
  dir: string,
  paths: Record<string, Exported>,
): [string, string][] =>
  Object.entries(paths).flatMap(([sub, to]): [string, string][] => {
    const path = typeof to === 'string' ? to : (to['bun'] ?? to['default']);
    return path === undefined ? [] : [[`${name}${sub.slice(1)}`, join(dir, path)]];
  });

const IMPORTS = [
  ...Object.entries(packageJson.imports),
  ...exportsOf(packageJson.name, '.', packageJson.exports),
  ...exportsOf(addonA11y.name, 'packages/addon-a11y', addonA11y.exports),
  ...exportsOf(addonBaseline.name, 'packages/addon-baseline', addonBaseline.exports),
  ...exportsOf(addonCompose.name, 'packages/addon-compose', addonCompose.exports),
  ...exportsOf(addonFlow.name, 'packages/addon-flow', addonFlow.exports),
  ...exportsOf(
    addonSemanticSearch.name,
    'packages/addon-semantic-search',
    addonSemanticSearch.exports,
  ),
  ...exportsOf(addonSlides.name, 'packages/addon-slides', addonSlides.exports),
  ...exportsOf(addonMdx.name, 'packages/addon-mdx', addonMdx.exports),
];

/** The file (its ending may be missing) that an import names: relative, or one of `IMPORTS`. */
function importedBase(from: string, spec: string): string | undefined {
  if (spec.startsWith('.')) return resolve(dirname(join(ROOT, from)), spec);
  for (const [name, path] of IMPORTS) {
    const [start = '', end] = name.split('*');
    if (spec === name) return join(ROOT, path);
    if (end !== undefined && spec.startsWith(start) && spec.endsWith(end))
      return join(ROOT, path.replace('*', spec.slice(start.length, spec.length - end.length)));
  }
  return undefined;
}

/** A source file in a string: `'../../src/ui/manager/main.ts'`, `'packages/addon-flow/src/preset'` */
const PATH = /['"`](?:\.\.\/)*((?:packages\/[\w-]+\/)?src\/[\w/.-]+?)(?:\.tsx?)?['"`]/gu;

/** Test files that import `target`, directly or through other files. */
function testsFor(target: string): string[] {
  const files = filesIn('**/*.{ts,tsx}');
  const users = new Map<string, Set<string>>();
  const add = (from: string, base: string): void => {
    const hit = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find(
      (c) => /\.tsx?$/u.test(c) && existsSync(c),
    );
    if (hit === undefined) return;
    const rel = relative(ROOT, hit);
    if (!users.has(rel)) users.set(rel, new Set());
    users.get(rel)?.add(from);
  };
  const link = (from: string, spec: string): void => {
    const base = importedBase(from, spec);
    if (base !== undefined) add(from, base);
  };
  for (const f of files) {
    const code = readFileSync(join(ROOT, f), 'utf8');
    for (const m of code.matchAll(/(?:from|import|require\()\s*\(?\s*['"]([^'"]+)['"]/gu))
      link(f, m[1] ?? '');
    // files that are bundled, or imported at run time, by their path from the root
    for (const m of code.matchAll(PATH)) add(f, join(ROOT, m[1] ?? ''));
  }
  const seen = new Set([target]);
  const queue = [target];
  const tests = new Set<string>();
  for (let cur = queue.shift(); cur !== undefined; cur = queue.shift())
    for (const u of users.get(cur) ?? [])
      if (!seen.has(u)) {
        seen.add(u);
        queue.push(u);
        if (/\.test\.tsx?$/u.test(u)) tests.add(u);
      }
  return [...tests]
    .filter((t) => !SLOW.has(t) || t.includes(target.replace(/^src\/|\.tsx?$/gu, '')))
    .toSorted();
}

/** Tests that run src code where coverage can't see it: another process, or a page in Chrome. */
const OTHER_PROCESS = /Bun\.spawn|Bun\.\$|child_process|spawnSync|WebView|runStories|src\/cli\b/u;

/** For one src file: how often each test file executed each line of it. */
type Hits = Map<string, Map<number, number>>;

function hitsOf(target: string, tests: string[]): Hits {
  const hash = new Bun.CryptoHasher('sha256');
  for (const f of filesIn('**/*').toSorted()) hash.update(f).update(readFileSync(join(ROOT, f)));
  const dir = join(WORK, 'coverage', hash.digest('hex').slice(0, 16));
  mkdirSync(dir, { recursive: true });
  return new Map(
    tests.map((test) => {
      const kept = join(dir, `${test.replaceAll('/', '_')}.lcov`);
      if (!existsSync(kept)) {
        // bunfig.toml's coverageDir wins over the flag, so the report is moved from there
        Bun.spawnSync(
          [
            'bun',
            'test',
            '--isolate',
            '--timeout',
            '20000',
            '--coverage',
            '--coverage-reporter',
            'lcov',
            test,
          ],
          { cwd: ROOT, stdout: 'ignore', stderr: 'ignore' },
        );
        writeFileSync(kept, readFileSync(join(ROOT, 'coverage/lcov.info')));
      }
      const [, part = ''] = readFileSync(kept, 'utf8').split(`SF:${target}\n`);
      const lines = part.slice(0, part.indexOf('end_of_record')).matchAll(/^DA:(\d+),(\d+)/gmu);
      return [test, new Map([...lines].map((m) => [Number(m[1]), Number(m[2])]))] as const;
    }),
  );
}

/** The test files that can notice a change on `line`, in the order to run them. */
function testsReaching(line: number, tests: string[], hits: Hits): [string[], string[]] {
  // a line coverage says nothing about (the middle of a long expression): any test that ran the file
  const known = [...hits.values()].some((lines) => lines.has(line));
  const reaches = (test: string): boolean => {
    const lines = hits.get(test) ?? new Map<number, number>();
    return known ? (lines.get(line) ?? 0) > 0 : lines.size > 0;
  };
  const near = tests.filter(reaches);
  const other = tests.filter(
    (t) => !near.includes(t) && OTHER_PROCESS.test(readFileSync(join(ROOT, t), 'utf8')),
  );
  return [near, other];
}

function run(tests: string[]): boolean {
  if (tests.length === 0) return true;
  const r = Bun.spawnSync(['bun', 'test', '--isolate', '--bail', '--timeout', '20000', ...tests], {
    cwd: ROOT,
    stdout: 'ignore',
    stderr: 'ignore',
    timeout: 300_000,
  });
  return r.exitCode === 0;
}

let restore: (() => void) | undefined;
process.on('SIGINT', () => {
  restore?.();
  process.exit(130);
});

mkdirSync(OUT, { recursive: true });
for (const rel of process.argv.slice(2)) {
  const file = join(ROOT, rel);
  const code = readFileSync(file, 'utf8');
  const tests = testsFor(rel);
  if (tests.length === 0 || !run(tests)) {
    console.log(
      `${rel}: ${tests.length === 0 ? 'no test imports it' : 'tests fail before mutating'}`,
    );
    continue;
  }
  const hits = hitsOf(rel, tests);
  const all = mutantsOf(rel, code);
  let seed = 42;
  const random = (): number =>
    (seed = (seed * 1_103_515_245 + 12_345) & 0x7f_ff_ff_ff) / 0x7f_ff_ff_ff;
  const pool = [...all];
  const picked: Mutant[] = [];
  while (pool.length > 0 && picked.length < MAX)
    picked.push(...pool.splice(Math.floor(random() * pool.length), 1));
  restore = () => {
    writeFileSync(file, code);
  };
  const survived: (Mutant & { source: string })[] = [];
  try {
    for (const m of picked.toSorted((a, b) => a.start - b.start)) {
      writeFileSync(file, code.slice(0, m.start) + m.text + code.slice(m.end));
      const [near, other] = testsReaching(m.line, tests, hits);
      if (run(near) && run(other))
        survived.push({ ...m, source: code.split('\n')[m.line - 1]?.trim() ?? '' });
    }
  } finally {
    restore();
    restore = undefined;
  }
  const killed = picked.length - survived.length;
  writeFileSync(
    join(OUT, `${rel.replaceAll('/', '_')}.json`),
    JSON.stringify(
      { file: rel, mutants: all.length, picked: picked.length, killed, tests, survived },
      null,
      2,
    ),
  );
  console.log(`${rel}: ${String(killed)}/${String(picked.length)} caught`);
  for (const s of survived)
    console.log(`  survived ${rel}:${String(s.line)}  ${s.desc}  | ${s.source.slice(0, 100)}`);
}
