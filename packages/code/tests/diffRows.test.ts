/** What changed, as rows: worked out from two texts, and read from a patch. */
import { describe, expect, test } from 'bun:test';

import { pairsOf } from '../src/diffPairs';
import { diffOf, patchOf, piecesOf, type FileDiff, type Row } from '../src/diffRows';

/** Each row as `git diff` would write it, a fold as its number of lines. */
const written = ({ blocks }: FileDiff): string[] =>
  blocks.flatMap((block) => {
    if (block.kind === 'gap') return [`@${block.line}`];
    if (block.kind === 'fold') return [`…${block.rows.length}`];
    return block.rows.map(
      ({ text, before, after }) =>
        `${before === undefined ? '+' : after === undefined ? '-' : ' '}${text}`,
    );
  });
const words = (row: Row | undefined): string[] =>
  (row?.changed ?? []).map(([from, to]) => row?.text.slice(from, to) ?? '');
const rowsOf = ({ blocks }: FileDiff): Row[] =>
  blocks.flatMap((block) => (block.kind === 'gap' ? [] : block.rows));

describe('two texts', () => {
  test('keep the lines around a change and fold the rest', () => {
    const lines = Array.from({ length: 20 }, (_, at) => `line ${at + 1}`);
    const after = lines.with(9, 'line ten');
    const diff = diffOf(lines.join('\n'), after.join('\n'), 2);
    expect(written(diff)).toEqual([
      '…7',
      ' line 8',
      ' line 9',
      '-line 10',
      '+line ten',
      ' line 11',
      ' line 12',
      '…8',
    ]);
    expect([diff.added, diff.removed]).toEqual([1, 1]);
    const last = rowsOf(diff).find(({ text }) => text === 'line 11');
    expect([last?.before, last?.after]).toEqual([11, 11]);
  });

  test('do not fold so few lines that the button would take their room, nor any with no end of context', () => {
    expect(written(diffOf('a\nb\nc', 'a\nb\nd', 0))).toEqual([' a', ' b', '-c', '+d']);
    const long = Array.from({ length: 50 }, (_, at) => `${at}`).join('\n');
    expect(written(diffOf(long, `${long}\nx`, Number.POSITIVE_INFINITY))).toHaveLength(51);
  });

  test('say when nothing changed, and when only the ends of the lines did', () => {
    expect(diffOf('a\nb', 'a\nb', 3)).toMatchObject({ note: 'same', blocks: [] });
    expect(diffOf('a\nb', 'a\r\nb\r\n', 3)).toMatchObject({ note: 'sameLines', blocks: [] });
  });

  test('an empty text has no line that goes away', () => {
    expect(written(diffOf('', 'a\n', 3))).toEqual(['+a']);
    expect(written(diffOf('a', '', 3))).toEqual(['-a']);
    expect(diffOf('', '', 3).note).toBe('same');
  });

  test('mark the words that changed, but not in a line that became another one', () => {
    const [was, now] = rowsOf(diffOf('const a = foo(1);', 'const a = bar(1);', 3));
    expect(words(was)).toEqual(['foo']);
    expect(words(now)).toEqual(['bar']);
    const [other] = rowsOf(diffOf('return items;', 'import x from "y"', 3));
    expect(other?.changed).toBeUndefined();
    const [, japanese] = rowsOf(diffOf('明日の会議は三時です', '明日の会議は五時です', 3));
    expect(words(japanese)).toEqual(['五']);
  });

  test('two long texts with nothing in common are one in place of the other, soon', () => {
    const many = (word: string): string =>
      Array.from({ length: 8000 }, (_, at) => `${word} ${(at * 7919) % 50}`).join('\n');
    const start = performance.now();
    const diff = diffOf(many('a'), many('b'), 3);
    expect([diff.added, diff.removed]).toEqual([8000, 8000]);
    expect(performance.now() - start).toBeLessThan(5000);
  });
});

describe('lines side by side', () => {
  const pair = (before: string, after: string): string[] => {
    const rows = (text: string): { text: string }[] =>
      text.split('|').map((line) => ({ text: line }));
    return pairsOf(rows(before), rows(after)).map((two) =>
      two.map((row) => row?.text ?? '').join(' > '),
    );
  };
  test('a line stands beside what became of it, also when others came before', () => {
    expect(pair('await save();|done(3);', 'try {|await save();|}|done(5);')).toEqual([
      ' > try {',
      'await save(); > await save();',
      ' > }',
      'done(3); > done(5);',
    ]);
  });
  test('lines with nothing in common stand in their order, and none is lost', () => {
    expect(pair('a|b', 'x|y|z')).toEqual(['a > x', 'b > y', ' > z']);
    const long = Array.from({ length: 200 }, (_, at) => `l${at}`).join('|');
    expect(pair(long, long)).toHaveLength(200);
  });
});

describe('a patch', () => {
  const PATCH = `diff --git a/a.ts b/b.ts
similarity index 90%
rename from a.ts
rename to b.ts
--- a/a.ts
+++ b/b.ts
@@ -4,3 +4,3 @@ function x() {
 one
-two
+three
 four
\\ No newline at end of file
diff --git a/new.txt b/new.txt
new file mode 100644
--- /dev/null
+++ b/new.txt
@@ -0,0 +1 @@
+hello
diff --git a/x.png b/x.png
Binary files a/x.png and b/x.png differ
diff --git a/run.sh b/run.sh
old mode 100644
new mode 100755
`;
  test('gives each file with its names, its lines and what became of it', () => {
    const [moved, created, picture, mode] = patchOf(PATCH) ?? [];
    expect(moved).toMatchObject({ name: 'b.ts', was: 'a.ts', added: 1, removed: 1 });
    expect(moved === undefined ? [] : written(moved)).toEqual([
      '@4',
      ' one',
      '-two',
      '+three',
      ' four',
    ]);
    expect(moved === undefined ? [] : rowsOf(moved).map(({ isEnd }) => isEnd)).toEqual([
      undefined,
      undefined,
      undefined,
      true,
    ]);
    expect(created).toMatchObject({ name: 'new.txt', was: undefined, state: 'created' });
    expect(created?.blocks[0]?.kind).toBe('rows');
    expect(picture).toMatchObject({ name: 'x.png', note: 'binary' });
    expect(mode).toMatchObject({ name: 'run.sh', note: 'noLines' });
  });

  test('of diff -u keeps folders that only look like those of git', () => {
    const [file] = patchOf('--- lib/a.txt\n+++ lib/a.txt\n@@ -1 +1 @@\n-a\n+b\n') ?? [];
    expect(file).toMatchObject({ name: 'lib/a.txt', added: 1, removed: 1 });
  });

  test('that is empty has no files, and a text that is no patch is not one', () => {
    expect(patchOf('\n')).toEqual([]);
    expect(patchOf('hello\nworld')).toBeUndefined();
    expect(patchOf('--- a/x\n+++ b/x\n@@ -1,9 +1,9 @@\n cut off\n')).toBeUndefined();
  });
});

test('changed words cut through the colors without losing a character', () => {
  const row: Row = {
    text: 'const a = 1;',
    changed: [
      [3, 7],
      [10, 11],
    ],
  };
  const pieces = piecesOf(row, [{ text: 'const', role: 'keyword' }, { text: ' a = 1;' }]);
  expect(pieces.map(({ text }) => text).join('')).toBe(row.text);
  expect(pieces).toEqual([
    { text: 'con', role: 'keyword' },
    { text: 'st', role: 'keyword', isChanged: true },
    { text: ' a', isChanged: true },
    { text: ' = ' },
    { text: '1', isChanged: true },
    { text: ';' },
  ]);
});
