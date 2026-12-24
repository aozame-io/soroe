/** AsciiMath as TeX, compared by hand with what https://asciimath.org draws. */
import { describe, expect, test } from 'bun:test';

import { texOf } from '../src/math/asciiMath';
import { mathjax } from '../src/math/mathjax';

/** Without what only sets the size of brackets and the space beside them. */
const tex = (ascii: string): string =>
  texOf(ascii)
    .replace(String.raw`\displaystyle `, '')
    .replaceAll(/\\mathopen\{\}|\\left|\\right|\s|(?<=\{)\{(?=[^{}]*\}\})|(?<=\{[^{}]*\})\}/gu, '');

describe('AsciiMath', () => {
  test.each([
    ['x^2+y_1^2', String.raw`x^{2}+y_{1}^{2}`],
    ['3.14x', '3.14x'],
    ['a/b', String.raw`\frac{a}{b}`],
    ['(a+b)/(c+d)', String.raw`\frac{a+b}{c+d}`],
    ['1/2x', String.raw`\frac{1}{2}x`],
    ['a//b', 'a/b'],
    ['sum_(i=1)^n i', String.raw`\sum_{i=1}^{n}i`],
    ['x^-1', 'x^{-1}'],
    ['sinx', String.raw`\sinx`],
    ['sin^2(x)/y', String.raw`\frac{\sin^{2}(x)}{y}`],
    ['f/2', String.raw`\frac{f}{2}`],
    ['f(x)/2', String.raw`\frac{f(x)}{2}`],
    ['a -> b >= c', String.raw`a\tob\gec`],
    ['alpha_|_', String.raw`\alpha\bot`],
    ['x in RR', String.raw`x\in\mathbb{R}`],
    ['dy/dx', String.raw`\frac{dy}{dx}`],
    ['sqrt(x)', String.raw`\sqrt{x}`],
    ['root(3)(x)', String.raw`\sqrt[{3}]{x}`],
    ['overset(a)(b)', String.raw`\overset{a}{b}`],
    ['color(red)(x)', '{x}'],
    ['bb(A)', String.raw`\mathbf{A}`],
    ['abs(x)', '|{x}|'],
    ['|x|', '|x|'],
    ['{x|x>0}', String.raw`\{x\midx>0\}`],
    ['(:a:)', String.raw`\langlea\rangle`],
    ['{:a)', '.a)'],
    ['"a b" x', String.raw`\text{ab}x`],
    ['text(a_b)', String.raw`\text{a_b}`],
    ['text', String.raw`\text{text}`],
    [String.raw`"{$\}"`, String.raw`\{\$\backslash\}`],
    ['日%', String.raw`日\%`],
  ])('%s', (ascii, expected) => {
    const same = (text: string): string => text.replaceAll(/[{}]/gu, '');
    expect(same(tex(ascii))).toBe(same(expected));
  });

  test('rows of one length are a table, and other lists of brackets are not', () => {
    const table = String.raw`\begin{array}{cc}a & b \\ c & d\end{array}`;
    expect(texOf('[[a,b],[c,d]]')).toContain(table);
    expect(texOf('((a,b),(c,d))')).toContain(table);
    expect(texOf('{(a,b),(c,d):}')).toContain(`{ ${table.replace('{cc}', '{ll}')}\\right.`);
    for (const list of ['[[a,b],[c]]', '(a,b)', '[[a,b]]', '(a,(b,c))'])
      expect(texOf(list)).not.toContain('array');
  });

  test('whatever is written, MathJax can draw it', async () => {
    const formulas = await mathjax();
    const odd = [
      '',
      '^',
      '_',
      '/',
      'a_',
      'a^',
      '1/',
      '|',
      '||',
      '(',
      ')',
      '(1 2',
      '1 2)',
      '"a',
      'sqrt',
    ];
    const signs = [
      'a#b',
      'a&b',
      'a$b',
      'a~b',
      'a%b',
      '\\',
      '{',
      '}',
      'text(',
      'frac',
      '2^3^4',
      'sin',
      "x'",
    ];
    for (const ascii of [...odd, ...signs])
      expect([ascii, formulas(ascii, 'ascii')]).not.toContain(undefined);
  });

  test('bars that are never closed are looked for once', () => {
    const start = performance.now();
    texOf('|('.repeat(100));
    texOf('|a'.repeat(2001));
    expect(performance.now() - start).toBeLessThan(2000);
  });
  test('tables in tables are read once, and too many of them are not read', async () => {
    const nested = (depth: number): string =>
      depth === 0 ? '1' : `[[${nested(depth - 1)},1],[1,1]]`;
    const start = performance.now();
    expect(texOf(nested(20)).split(String.raw`\begin{array}`)).toHaveLength(21);
    expect(() => texOf(nested(2000))).toThrow('too deep');
    const formulas = await mathjax();
    expect(formulas(nested(2000), 'ascii')).toBeUndefined();
    expect(performance.now() - start).toBeLessThan(5000);
  });
});
