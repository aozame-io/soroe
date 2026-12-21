/**
 * Mutation sample: how many small bugs planted in a source file do the unit tests catch?
 *
 * For each file given, it finds the operators and literals that a typo would change (`===` ↔ `!==`,
 * `<` ↔ `<=`, `&&` ↔ `||`, `??` → `&&`, true ↔ false, a dropped `!`, an `if` forced either way,
 * a dropped call, `return x` → `return undefined`, a string emptied, a number off by one), picks
 * `MAX` of them at random (fixed seed, so reruns pick the same ones), writes each into the file in
 * turn and runs the test files that import it (directly or through other src files) with
 * `bun test --bail`. A mutant the tests still pass on "survived": either a gap in the tests or a
 * change that makes no difference (a cache size, a fast path). Read the survivors, not the score.
 *
 * The file is changed **in place** and put back after each mutant (also on Ctrl+C), so don't edit
 * the checkout while it runs. Results go to results/<file>.json.
 *
 *   bun bench/mutation/mutate.ts src/csf.ts src/storySort.ts   # given files
 *   MAX=40 bun bench/mutation/mutate.ts src/png.ts              # more mutants per file (default 25)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

/** TypeScript (for its parser): the checkout's copy, else one installed once under $WORK. */
async function loadTypeScript(): Promise<typeof import('typescript')> {
  try {
    return (await import('typescript')).default;
  } catch {
    const work = process.env['WORK'] ?? '/tmp/soroe-mutation';
    mkdirSync(work, { recursive: true });
    if (!existsSync(join(work, 'node_modules/typescript/package.json'))) {
      writeFileSync(join(work, 'package.json'), '{"private":true}');
      Bun.spawnSync(['bun', 'add', '--exact', 'typescript@5.9.3'], { cwd: work });
    }
    return (await import(join(work, 'node_modules/typescript/lib/typescript.js'))).default;
  }
}
const ts = await loadTypeScript();

const ROOT = resolve(import.meta.dir, '../..');
const OUT = join(import.meta.dir, 'results');
const MAX = Number(process.env['MAX'] ?? 25);
// The slowest file (about a minute) is left out unless the module is its subject
const SLOW = new Set(['tests/runner.test.ts']);

type Mutant = { start: number; end: number; text: string; desc: string; line: number };

function mutantsOf(file: string, code: string): Mutant[] {
  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const out: Mutant[] = [];
  const add = (n: ts.Node, text: string, desc: string): void => {
    const start = n.getStart(sf);
    out.push({
      start,
      end: n.getEnd(),
      text,
      desc,
      line: sf.getLineAndCharacterOfPosition(start).line + 1,
    });
  };
  const swap = new Map<ts.SyntaxKind, string>([
    [ts.SyntaxKind.EqualsEqualsEqualsToken, '!=='],
    [ts.SyntaxKind.ExclamationEqualsEqualsToken, '==='],
    [ts.SyntaxKind.LessThanToken, '<='],
    [ts.SyntaxKind.LessThanEqualsToken, '<'],
    [ts.SyntaxKind.GreaterThanToken, '>='],
    [ts.SyntaxKind.GreaterThanEqualsToken, '>'],
    [ts.SyntaxKind.AmpersandAmpersandToken, '||'],
    [ts.SyntaxKind.BarBarToken, '&&'],
    [ts.SyntaxKind.MinusToken, '+'],
    [ts.SyntaxKind.QuestionQuestionToken, '&&'],
  ]);
  const inType = (n: ts.Node): boolean => {
    for (let p = n.parent; p !== undefined; p = p.parent)
      if (ts.isTypeNode(p) || ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) return true;
    return false;
  };
  const visit = (n: ts.Node): void => {
    if (inType(n)) return;
    if (ts.isBinaryExpression(n)) {
      const to = swap.get(n.operatorToken.kind);
      if (to !== undefined) add(n.operatorToken, to, `${n.operatorToken.getText(sf)} → ${to}`);
    }
    if (n.kind === ts.SyntaxKind.TrueKeyword) add(n, 'false', 'true → false');
    if (n.kind === ts.SyntaxKind.FalseKeyword) add(n, 'true', 'false → true');
    if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.ExclamationToken)
      add(n, n.operand.getText(sf), 'drop !');
    if (ts.isIfStatement(n)) {
      add(n.expression, 'true', 'if (…) → if (true)');
      add(n.expression, 'false', 'if (…) → if (false)');
    }
    if (ts.isConditionalExpression(n)) {
      add(n.condition, 'true', '… ? : → true ? :');
      add(n.condition, 'false', '… ? : → false ? :');
    }
    if (ts.isExpressionStatement(n) && ts.isCallExpression(n.expression)) add(n, ';', 'drop call');
    if (ts.isReturnStatement(n) && n.expression !== undefined && !ts.isIdentifier(n.expression))
      add(n, 'return undefined as never;', 'return … → return undefined');
    const p = n.parent;
    if (
      ts.isStringLiteral(n) &&
      n.text !== '' &&
      !ts.isPropertyAssignment(p) &&
      !ts.isElementAccessExpression(p) &&
      !ts.isCallExpression(p) &&
      !ts.isCaseClause(p)
    )
      add(n, "''", `${n.getText(sf).slice(0, 30)} → ''`);
    if (ts.isNumericLiteral(n) && (ts.isBinaryExpression(p) || ts.isReturnStatement(p))) {
      const to = String(Number(n.text) + 1);
      add(n, to, `${n.text} → ${to}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

/** Test files that import `target`, directly or through other files under src/. */
function testsFor(target: string): string[] {
  const files = ['src', 'tests'].flatMap((d) => [
    ...new Bun.Glob(`${d}/**/*.{ts,tsx}`).scanSync(ROOT),
  ]);
  const users = new Map<string, Set<string>>();
  const link = (from: string, spec: string): void => {
    const base = spec.startsWith('#internal/')
      ? join(ROOT, 'src', spec.slice('#internal/'.length))
      : spec.startsWith('.')
        ? resolve(dirname(join(ROOT, from)), spec)
        : undefined;
    if (base === undefined) return;
    const hit = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find(
      (c) => /\.tsx?$/u.test(c) && existsSync(c),
    );
    if (hit === undefined) return;
    const rel = relative(ROOT, hit);
    if (!users.has(rel)) users.set(rel, new Set());
    users.get(rel)?.add(from);
  };
  for (const f of files) {
    const code = readFileSync(join(ROOT, f), 'utf8');
    for (const m of code.matchAll(/(?:from|import|require\()\s*\(?\s*['"]([^'"]+)['"]/gu))
      link(f, m[1] ?? '');
    // tests that bundle a src file by its path
    for (const m of code.matchAll(/['"`](?:\.\.\/)*(src\/[\w/.-]+?)(?:\.tsx?)?['"`]/gu))
      link('x', `./${m[1] ?? ''}`);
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

function run(tests: string[]): boolean {
  const r = Bun.spawnSync(['bun', 'test', '--isolate', '--bail', ...tests], {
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
      if (run(tests)) survived.push({ ...m, source: code.split('\n')[m.line - 1]?.trim() ?? '' });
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
