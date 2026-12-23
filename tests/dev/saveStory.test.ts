/** Controls の「Update story」「Create new story」が書き換えるファイルの中身。 */
import { describe, expect, test } from 'bun:test';

import { duplicateStory } from '../../src/saveStory/duplicate';
import { updateArgs } from '../../src/saveStory/edit';
import { tokenize } from '../../src/saveStory/tokens';
import type { Args } from '../../src/types';

const HEAD = `import { fn } from '@soroe/soroe';
const meta = { component: Button };
export default meta;
`;

/** The part of the file after the head. */
const update = (source: string, args: Args, story = 'A'): string => {
  const out = updateArgs(HEAD + source, story, args);
  expect(out.startsWith(HEAD)).toBe(true);
  return out.slice(HEAD.length);
};
const copy = (source: string, changed: Args, unchanged: Args = {}, story = 'A'): string => {
  const out = duplicateStory(HEAD + source, story, { name: 'Copy', changed, unchanged });
  // 元の中身はそのまま残り、後ろに足すだけ
  expect(out.startsWith((HEAD + source).trimEnd())).toBe(true);
  return out.slice(out.indexOf('export const Copy'));
};

describe('update story', () => {
  test('replaces the value of an arg and keeps comments, JSX and spies around it', () => {
    const source = `export const A: Story = {
  args: {
    label: 'Hi', // it's a comment
    icon: <b title="}">Don't {'{'}</b>,
    onClick: fn<(a: A, b: B) => void>(),
    match: /['"}]/u,
    text: \`\${{ a: '}' }.a}\`,
  },
};
`;
    expect(update(source, { label: 'Bye' })).toBe(source.replace("'Hi'", "'Bye'"));
    expect(update(source, {})).toBe(source);
  });

  test('adds args that are not there yet', () => {
    expect(update('export const A: Story = {};\n', { label: 'x' })).toBe(
      "export const A: Story = {\n  args: {\n    label: 'x',\n  },\n};\n",
    );
    expect(update("export const A = { args: { label: 'x' } };\n", { size: 1 })).toBe(
      "export const A = { args: { label: 'x', size: 1 } };\n",
    );
    expect(update("export const A = { args: { label: 'x', } };\n", { size: 1 })).toBe(
      "export const A = { args: { label: 'x', size: 1 } };\n",
    );
    expect(update('export const A = { args: { /* none */ } };\n', { size: 1 })).toBe(
      'export const A = { args: { /* none */ size: 1 } };\n',
    );
    expect(
      update("export const A = {\n  args: {\n    label: 'x' // last\n  }\n}\n", { size: 1 }),
    ).toBe("export const A = {\n  args: {\n    label: 'x', // last\n    size: 1,\n  }\n}\n");
    expect(update("export const A = {\n  args: {\n    label: 'x'\n  }\n}\n", { size: 1 })).toBe(
      "export const A = {\n  args: {\n    label: 'x',\n    size: 1,\n  }\n}\n",
    );
  });

  test('breaks a line that gets too long', () => {
    const long = 'long '.repeat(12);
    expect(update("export const A = { args: { a: 'x', b } };\n", { b: 1, c: long, d: long })).toBe(
      `export const A = { args: {\n  a: 'x',\n  b: 1,\n  c: '${long}',\n  d: '${long}',\n} };\n`,
    );
  });

  test('prints values as code in the style of the file', () => {
    const args = {
      a: "it's",
      b: `"both" 'quotes'\n`,
      c: [1, null, { 'aria-label': true }],
      d: {},
      e: new Date(0),
      ['__proto__']: 1,
      'data-x': Array.from({ length: 30 }, (_, i) => i * 1000),
    };
    const out = update('export const A = {};\n', args);
    expect(out).toContain('a: "it\'s",');
    expect(out).toContain(String.raw`b: '"both" \'quotes\'\n',`);
    expect(out).toContain("c: [1, null, { 'aria-label': true }],");
    expect(out).toContain('d: {},');
    expect(out).toContain("e: new Date('1970-01-01T00:00:00.000Z'),");
    expect(out).toContain("['__proto__']: 1,");
    expect(out).toContain("'data-x': [\n      0,\n      1000,\n");
    const tabs = updateArgs('import "a";\nconst x = {\n\ty: "z",\n};\nexport const A = {};', 'A', {
      label: 'x',
    });
    expect(tabs).toEndWith('export const A = {\n\targs: {\n\t\tlabel: "x",\n\t},\n};');
  });

  test('follows spreads, CSF 2, CSF factories and export lists', () => {
    expect(update("export const A = { args: { ...B.args, l: 'x' } };", { l: 'y', m: 1 })).toBe(
      "export const A = { args: { ...B.args, l: 'y', m: 1 } };",
    );
    expect(update('export const A = { ...B };', { l: 'y' })).toBe(
      "export const A = {\n  ...B,\n  args: {\n    ...B.args,\n    l: 'y',\n  },\n};",
    );
    expect(update("export const A = T.bind({});\nA.args = { l: 'x' };", { l: 'y' })).toBe(
      "export const A = T.bind({});\nA.args = { l: 'y' };",
    );
    expect(update('export const A = (args) => <B {...args} />\nconst z = 1;', { l: 1 })).toBe(
      'export const A = (args) => <B {...args} />\nA.args = {\n  l: 1,\n};\nconst z = 1;',
    );
    expect(update('export const A = meta.story();', { l: 1 })).toBe(
      'export const A = meta.story({\n  args: {\n    l: 1,\n  },\n});',
    );
    expect(update('export const A = B.extend({ args: { l: 0 }, });', { l: 1 })).toBe(
      'export const A = B.extend({ args: { l: 1 }, });',
    );
    expect(
      update('const L = ({ args: { l: 0 } }) satisfies S;\nexport { L as A };', { l: 1 }),
    ).toBe('const L = ({ args: { l: 1 } }) satisfies S;\nexport { L as A };');
    expect(
      update("export const A = { args: { ['l']: 0, 'm': 1, n } };", { l: 1, m: 2, n: 3 }),
    ).toBe("export const A = { args: { ['l']: 1, 'm': 2, n: 3 } };");
  });

  test('code that only reads the args of the story does not get in the way', () => {
    const reads = "export const B = { args: { l: A.args.l, m: A.args['l'].length } };\n";
    expect(update(`export const A = { args: { l: 'x' } };\n${reads}`, { l: 'y' })).toBe(
      `export const A = { args: { l: 'y' } };\n${reads}`,
    );
  });

  test.each([
    ['export const A = { args: { l: 0, ...B.args } };', /spread after it/u],
    ['export const A = { args: { l: 0, [k]: 1 } };', /could override/u],
    ['export const A = { args: { l: 0, get x() { return 1; } } };', /could override/u],
    ['export const A = { args: { l: 0, l: 1 } };', /set twice/u],
    ['export const A = { args: { l: 0 }, ...B };', /could override its args/u],
    ['export const A = { args: B.args };', /not an object written/u],
    ['export const A = { args() {} };', /not an object written/u],
    ['export const A = { ...B, ...C };', /cannot be read/u],
    ['export const A = { ...make() };', /cannot be read/u],
    ['export const A = { args: {} };\nA.args = {};', /more than once/u],
    ["export const A = { args: {} };\nA.args.l = 'x';", /other code/u],
    ["export const A = { args: {} };\nA.args['l'].m = 'x';", /other code/u],
    ['export const A = B;', /not written as an object/u],
    ['const L = {};\nexport { L as A, L as B };', /same story under another name/u],
    ['export const B = {};', /not declared/u],
    ["export const A = 'x;", /could not be read/u],
    ['export const A = `x;', /could not be read/u],
    ['export const A = {;', /could not be read/u],
  ])('leaves %p alone', (source, message) => {
    expect(() => update(source, { l: 1 })).toThrow(message);
  });
});

describe('create new story', () => {
  test('copies the story without its name, with all args spelled out', () => {
    const source = `export const A: Story = {
  name: 'First',
  args: {
    // the text
    label: 'Hi',
    onClick: fn(),
  },
  play: async () => {},
};
`;
    expect(copy(source, { label: 'Bye' }, { size: 'm', onClick: 1 }))
      .toBe(`export const Copy: Story = {
  args: {
    onClick: fn(),
    size: 'm',
    label: 'Bye',
  },
  play: async () => {},
};
`);
  });

  test('handles one-line stories, spreads, factories and stories without args', () => {
    expect(copy("export const A = { args: { ...B.args, l: 1 }, name: 'x' };", { l: 2 })).toBe(
      'export const Copy = {\n  args: {\n    ...B.args,\n    l: 2,\n  },\n};\n',
    );
    expect(copy('export const A = { ...B };', { l: 2 })).toBe(
      'export const Copy = {\n  ...B,\n  args: {\n    ...B.args,\n    l: 2,\n  },\n};\n',
    );
    expect(copy("export const A = meta.story({ name: 'x' });", {})).toBe(
      'export const Copy = meta.story({ args: {} });\n',
    );
    expect(copy("export const A = meta.story({ name: 'x', });", {}, {})).toContain('args: {}');
    expect(copy('export const A = meta.story();', { l: 2 })).toBe(
      'export const Copy = meta.story({\n  args: {\n    l: 2,\n  },\n});\n',
    );
  });

  test('refuses CSF 2 stories and names the file already uses', () => {
    expect(() => copy('export const A = () => null;', {})).toThrow(/only stories written/u);
    expect(() => copy('const Copy: X = 1;\nexport const A = {};', {})).toThrow(/already uses/u);
    expect(() => copy('import { Copy } from "x";\nexport const A = {};', {})).toThrow(
      /already uses/u,
    );
    // 同じ名前のプロパティは変数ではない
    expect(copy('export const A = { Copy: x.Copy };', {})).toContain('Copy: x.Copy');
  });
});

describe('tokenize', () => {
  const kinds = (code: string, jsx = true): string[] =>
    tokenize(code, jsx).list.map((t) => `${t.kind}:${t.text}`);

  test('tells elements, type parameters, divisions and regular expressions apart', () => {
    expect(kinds('a = <><A.B c={"}"} d=\'>\' {...e}>x<br/>{/* } */}</A.B></>;')).toHaveLength(4);
    expect(kinds('a = <T,>(b: T) => b / 2 / c')).toContain('punct:<');
    expect(kinds('a = <T>(b)')).toContain('punct:<');
    expect(kinds('a = <A>x</B>')).toContain('punct:<');
    expect(kinds('return /[/]"/u.test(b)')).toContain('regexp:/[/]"/u');
    expect(kinds('a = <A>b', false)).toEqual([
      'word:a',
      'punct:=',
      'punct:<',
      'word:A',
      'punct:>',
      'word:b',
    ]);
  });
});
