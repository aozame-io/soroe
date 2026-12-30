import { expect, test } from 'bun:test';

import { codeMask } from '../../src/shared/csf/codeMask';

const file = (name: string, length: number): string =>
  `// ${name}\nconst a = '${name}';\n${'x;'.repeat(length / 2)}`;
const masked = (name: string, length: number): string =>
  `${' '.repeat(name.length + 3)}\nconst a = '${' '.repeat(name.length)}';\n${'x;'.repeat(length / 2)}`;

test('masks stay right when more text goes by than is remembered', () => {
  const names = ['one', 'two', 'three', 'four'];
  // 1.5 million characters each: the four do not fit in what is remembered, and are asked for twice
  [...names, ...names].forEach((name) => {
    expect(codeMask(file(name, 1_500_000)) === masked(name, 1_500_000)).toBe(true);
  });
});

test('a string over several lines keeps its line breaks', () => {
  expect(codeMask('const a = `b\ncd`;')).toBe('const a = ` \n  `;');
});
