/** What lint cannot see of Soroe's own JSX: which framework each file is compiled for. */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

const SRC = join(import.meta.dir, '../../src');
const PRAGMA = /^\/\*\* @jsxRuntime automatic \*\/\n\/\*\* @jsxImportSource (?<source>\S+) \*\/\n/u;
const transpiler = new Bun.Transpiler({ loader: 'tsx' });

/** What is wrong with how the file says its JSX is compiled, if it has any. */
function problem(file: string, code: string): string | undefined {
  if (!transpiler.scanImports(code).some((i) => /\/jsx-(?:dev-)?runtime$/u.test(i.path)))
    return undefined;
  const source = PRAGMA.exec(code)?.groups?.['source'];
  if (source === undefined) return `${file}: no @jsxRuntime / @jsxImportSource on its first lines`;
  return file.startsWith('client/') && source !== '#preact'
    ? `${file}: ${source}, not #preact`
    : undefined;
}

test('every file with JSX says what it is compiled for, and the screens use our Preact', async () => {
  // Without the pragma, the JSX is React's, or what the tsconfig of the user's project says
  const files = await Array.fromAsync(new Bun.Glob('**/*.tsx').scan({ cwd: SRC }));
  const found = await Promise.all(
    files.map(async (file) => problem(file, await Bun.file(join(SRC, file)).text())),
  );
  expect(files.length).toBeGreaterThan(10);
  expect(found.filter((p) => p !== undefined)).toEqual([]);
});

test('the check sees what it is for', () => {
  const head = (source: string): string =>
    `/** @jsxRuntime automatic */\n/** @jsxImportSource ${source} */\n`;
  const jsx = 'export const a = <i>1</i>;';
  expect(problem('client/a.tsx', jsx)).toContain('no @jsxRuntime');
  expect(problem('client/a.tsx', head('react') + jsx)).toContain('not #preact');
  expect(problem('client/a.tsx', head('#preact') + jsx)).toBeUndefined();
  expect(problem('renderers/a.tsx', head('react') + jsx)).toBeUndefined();
  expect(problem('client/a.tsx', 'export const a = 1;')).toBeUndefined();
});
