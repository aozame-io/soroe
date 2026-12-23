/** `mise run move` (scripts/move): what is rewritten after files move. */
import { expect, test } from 'bun:test';

import { expandMoves, rewriteAll } from '../../scripts/move/rewrite';

const files = new Map([
  [
    'src/shots.ts',
    "import { pixels } from './pixels';\nimport { isOk } from './checks';\nimport { ui } from './screens/part';\nexport const shots = [pixels, isOk, ui];\n",
  ],
  ['src/pixels.ts', 'export const pixels = 1;\n'],
  ['src/checks.ts', 'export const isOk = 1;\n'],
  ['src/screens/part.ts', "import { shots } from '../shots';\nexport const ui = shots;\n"],
  ['src/screens/index.ts', 'export {};\n'],
  [
    'src/make.ts',
    "import './screens';\nconst a = ownPath('#internal/shots');\nconst b = ownPath('#internal/checks');\nconst c = await import(`./pixels`);\nconst note = 'read ./nothing and \"./pixels\" here';\n",
  ],
  [
    'tests/shots.test.ts',
    "import { shots } from '../src/shots';\nmock.module('../src/pixels', () => shots);\n",
  ],
  [
    'package.json',
    '{ "exports": { "./shots": "./src/shots.ts" }, "files": ["packages/ui/src/shots.ts", "src/pixels.ts"] }\n',
  ],
  [
    'knip.ts',
    "export default { entry: ['src/shots.ts', 'src/shots.test.ts', 'src/pixels.ts-old'] };\n",
  ],
  [
    'docs/A.md',
    'See [shots](../src/shots.ts#L3), [pixels](../src/pixels.ts) and `src/shots.ts`. Not [x](https://e.com/src/shots.ts).\n',
  ],
]);
const tracked = new Set([...files.keys(), 'packages/ui/src/shots.ts']);

test('moved files, the files that point at them, and written paths are all rewritten', () => {
  const moves = expandMoves(
    [
      ['src/shots.ts', 'src/shots/taken.ts'],
      ['src/pixels.ts', 'src/shots/pixels.ts'],
    ],
    tracked,
  );
  expect(Object.fromEntries(rewriteAll(files, tracked, moves))).toEqual({
    // its own imports, seen from the new folder; a file that moved along stays next to it
    'src/shots.ts':
      "import { pixels } from './pixels';\nimport { isOk } from '../checks';\nimport { ui } from '../screens/part';\nexport const shots = [pixels, isOk, ui];\n",
    'src/screens/part.ts': "import { shots } from '../shots/taken';\nexport const ui = shots;\n",
    // an alias, a dynamic import and a string in a string; what points nowhere is left alone
    'src/make.ts':
      "import './screens';\nconst a = ownPath('#internal/shots/taken');\nconst b = ownPath('#internal/checks');\nconst c = await import(`./shots/pixels`);\nconst note = 'read ./nothing and \"./shots/pixels\" here';\n",
    'tests/shots.test.ts':
      "import { shots } from '../src/shots/taken';\nmock.module('../src/shots/pixels', () => shots);\n",
    // the same path inside a longer one is another file
    'package.json':
      '{ "exports": { "./shots": "./src/shots/taken.ts" }, "files": ["packages/ui/src/shots.ts", "src/shots/pixels.ts"] }\n',
    'knip.ts':
      "export default { entry: ['src/shots/taken.ts', 'src/shots.test.ts', 'src/pixels.ts-old'] };\n",
    'docs/A.md':
      'See [shots](../src/shots/taken.ts#L3), [pixels](../src/shots/pixels.ts) and `src/shots/taken.ts`. Not [x](https://e.com/src/shots.ts).\n',
  });
});

test('a folder moves with everything in it, and an index keeps its short form', () => {
  const moves = expandMoves([['src/screens/', 'src/views']], tracked);
  expect([...moves]).toEqual([
    ['src/screens/part.ts', 'src/views/part.ts'],
    ['src/screens/index.ts', 'src/views/index.ts'],
  ]);
  const changed = rewriteAll(files, tracked, moves);
  expect(changed.get('src/make.ts')).toContain("import './views';");
  expect(changed.get('src/shots.ts')).toContain("from './views/part'");
  // seen from the new folder, the same file is still one level up
  expect(changed.has('src/screens/part.ts')).toBe(false);
});

test('refuses what git does not have and a target that is taken', () => {
  expect(() => expandMoves([['src/nope.ts', 'src/a.ts']], tracked)).toThrow('src/nope.ts');
  expect(() => expandMoves([['src/pixels.ts', 'src/checks.ts']], tracked)).toThrow('行き先');
  // swapping two files is fine
  expect(
    expandMoves(
      [
        ['src/pixels.ts', 'src/checks.ts'],
        ['src/checks.ts', 'src/pixels.ts'],
      ],
      tracked,
    ).size,
  ).toBe(2);
});
