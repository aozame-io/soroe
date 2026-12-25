/** Languages by their names, and texts read into lines of colored pieces. */
import { describe, expect, test } from 'bun:test';

import { colorsOf, isLoaded, loadLanguage, MOST_COLORED, type Role } from '../src/colors';
import { CODE_ENDINGS, LANGUAGES, languageOf } from '../src/languages';
import { isIn, linesOf, longestOf } from '../src/lines';

const words = (text: string, language: string, role: Role): string[] =>
  (colorsOf(text, language) ?? [])
    .flat()
    .filter((piece) => piece.role === role)
    .map((piece) => piece.text);

describe('the language', () => {
  test('is told from a word, the end of a file name, or the whole name', () => {
    const told = ['tsx', 'Python', 'src/Button.TSX', 'Dockerfile', '.env', 'a/b/index.html', 'C++'];
    expect(told.map(languageOf)).toEqual([
      'typescript',
      'python',
      'typescript',
      'dockerfile',
      'ini',
      'xml',
      'cpp',
    ]);
    expect(['notes.txt', '', undefined, 'constructor'].map(languageOf)).toEqual(
      Array.from({ length: 4 }, () => undefined),
    );
  });
  test('has names that no other one has, and a viewer opens all of them', () => {
    const names = Object.entries(LANGUAGES).flatMap(([id, each]) =>
      `${id} ${each.names}`.trim().split(' '),
    );
    expect(new Set(names).size).toBe(names.length);
    expect(names.filter((name) => !CODE_ENDINGS.includes(name))).toEqual([]);
    expect(CODE_ENDINGS).toContain('txt');
  });
  test('can only hold languages that are there', () => {
    const inside = Object.values(LANGUAGES).flatMap((each) => each.inside ?? []);
    expect(inside.filter((name) => LANGUAGES[name] === undefined)).toEqual([]);
  });
});

describe('the colors', () => {
  test('are not there before the language is, nor for one that is not known', async () => {
    expect([isLoaded('lua'), colorsOf('local a', 'lua')]).toEqual([false, undefined]);
    await loadLanguage('lua');
    expect(words('local a = "b"', 'lua', 'keyword')).toEqual(['local']);
    await loadLanguage('klingon');
    expect([isLoaded('klingon'), colorsOf('a', 'klingon'), colorsOf('a', undefined)]).toEqual([
      false,
      undefined,
      undefined,
    ]);
  });
  test('every language loads and loses nothing of a text', async () => {
    const text = `a <b c="d">\n\n\t/* e */ "\${f}" // g\n# h\n`;
    await Promise.all(Object.keys(LANGUAGES).map(loadLanguage));
    Object.keys(LANGUAGES).forEach((language) => {
      const lines = colorsOf(text, language)?.map((line) => line.map((p) => p.text).join(''));
      expect([language, lines?.join('\n')]).toEqual([language, text]);
    });
  });
  test('know a comment over several lines, code in a string, and one language in another', async () => {
    await loadLanguage('typescript');
    expect(words('/* a\nb */\nlet c', 'typescript', 'comment')).toEqual(['/* a', 'b */']);
    expect(words(`\`a \${b} c\``, 'typescript', 'string')).toEqual(['`a ', ' c`']);
    expect(words('const a = (<b c="d" />);', 'typescript', 'tag')).toEqual(['b']);
    await loadLanguage('xml');
    expect(words('<script>let a = 1;</script>', 'xml', 'keyword')).toEqual(['let']);
  });
  test('are left out for a text that takes long to read', async () => {
    await loadLanguage('json');
    expect(colorsOf('1'.padEnd(MOST_COLORED), 'json')).toBeDefined();
    expect(colorsOf('1'.padEnd(MOST_COLORED + 1), 'json')).toBeUndefined();
  });
});

describe('the lines of a text', () => {
  test('end as on any system, and the last end starts no new one', () => {
    expect(linesOf('a\r\nb\rc\n')).toEqual(['a', 'b', 'c']);
    expect(linesOf('a\n\n')).toEqual(['a', '']);
    expect([linesOf(''), linesOf('\n')]).toEqual([[''], ['']]);
  });
  test('are found in what is marked', () => {
    const marked = [2, [4, 6]] as const;
    expect([1, 2, 3, 4, 6, 7].map((line) => isIn(line, marked))).toEqual([
      false,
      true,
      false,
      true,
      true,
      false,
    ]);
  });
  test('have a longest one', () => {
    expect([longestOf(['a', 'abc', '']), longestOf([])]).toEqual([3, 0]);
  });
});
