/**
 * The index reads a story file without running it, and only its code counts. Text that merely looks
 * like code (in a comment, a string, a template, a regular expression or between JSX tags) changes
 * nothing, and a title is the text the string stands for, not the way it is written.
 *
 *   // export default { title: 'Old' }       → the title stays the one of the real default export
 *   <p>Kid's menu</p>                        → the apostrophe opens no string
 *   const hint = "Primary.storyName = 'x'"   → the story keeps its name
 *   title: 'It\'s caf\u00e9'                 → It's café
 *
 * The expected answer is the model the file was written from. Storybook reads the file with a
 * parser, so it gives the same answers; `scripts/storybook/storybookAnswers.ts` is where its answers for
 * names and ids come from.
 *
 * Not covered: a lone `"` or `'` in JSX text with another quote after it on the same line (without
 * a parser nothing tells the two apart), and titles written as templates (Storybook refuses them).
 */
import { expect } from 'bun:test';

import {
  array,
  boolean,
  constantFrom,
  integer,
  record,
  string,
  uniqueArray,
  type Arbitrary,
} from 'fast-check';

import { analyzeCsf } from '../../../src/compile/indexer/indexer';
import { oracle } from '../oracle';

type Quote = 'single' | 'double' | 'escaped';
type Text = { text: string; quote: Quote };
type Story = { exportName: string; name?: Text | undefined; tags: string[]; play: boolean };
type MetaForm = 'direct' | 'named' | 'asDefault' | 'satisfies';
type File = {
  title: Text;
  tags: string[];
  form: MetaForm;
  stories: Story[];
  /** Positions in NOISE (between statements) and in MEMBERS (inside the objects). */
  noise: number[];
  members: number[];
};

/** Export names with the story names Storybook gives them (tests/oracles/catalog/storybookAnswers.json). */
const NAMES: Record<string, string> = {
  Primary: 'Primary',
  WithIcon: 'With Icon',
  Disabled: 'Disabled',
  通常: '通常',
  A: 'A',
};

const escapeFor = (quote: "'" | '"', text: string): string =>
  text
    .replaceAll('\\', String.raw`\\`)
    .replaceAll(quote, `\\${quote}`)
    .replaceAll('\n', String.raw`\n`);
/** Every character as an escape: `\u{e9}`, `\x41`, `\u0041`. */
const allEscaped = (text: string): string =>
  (text.match(/./gsu) ?? [])
    .map((c, i) => {
      const code = c.codePointAt(0) ?? 0;
      const hex = code.toString(16);
      if (code > 0xff_ff || i % 3 === 0) return `\\u{${hex}}`;
      return code <= 0xff && i % 3 === 1
        ? `\\x${hex.padStart(2, '0')}`
        : `\\u${hex.padStart(4, '0')}`;
    })
    .join('');

function literal({ text, quote }: Text): string {
  if (quote === 'single') return `'${escapeFor("'", text)}'`;
  if (quote === 'double') return `"${escapeFor('"', text)}"`;
  return `'${allEscaped(text)}'`;
}

const TICK = '`';
/** Statements that hold no story and no meta, whatever they look like. `$S` is a story of the file. */
const NOISE = [
  `// export default { title: 'Commented out' };`,
  `/* export const Ghost = { name: 'Ghost' }; */`,
  `/**\n * @example\n * export default { title: 'From a comment', tags: ['ghost'] };\n */`,
  `const hint = "export default { title: 'In a string' }";`,
  `const code = ${TICK}export const $S = { name: "In a template", tags: ['ghost'] } $\{1 + 1} }${TICK};`,
  `const quotes = /['"{]/u;`,
  `const menu = <p>Kid's menu {1}</p>;`,
  `const link = <a href="/x">http://example.com/it's</a>;`,
  `// $S.storyName = 'From a comment'`,
  `const later = "$S.storyName = 'In a string'; $S.play = 1";`,
  `const box: any = { $S: {} };\nbox.$S.storyName = 'Of another object';\nbox.$S.play = 1;`,
  `/* export const __namedExportsOrder = ['Zed']; */`,
  `// const meta = { title: 'Commented meta' };`,
  `const story = "export const $S = { name: 'In a string' }";`,
];

/** Members of an object that are not its title, name, tags or play. */
const MEMBERS = [
  `decorators: [(Story: any) => <p>Kid's menu<Story /></p>]`,
  `render: () => <b>Don't</b>`,
  `// tags: ['ghost'], title: 'Commented', name: 'Commented'`,
  `/* name: 'Ghost', play() {}, */`,
  `parameters: { docs: { description: { story: "it's // no comment { , tags: ['ghost']" } } }`,
  `args: { pattern: /[}'"]+/u, label: \`a } \${'b}'} ,\` }`,
  `argTypes: { title: { name: 'Inner', description: 'title: "Inner"' } }`,
  `loaders: [async () => ({ title: 'Inner', tags: ['ghost'], play: 1 })]`,
];

const pick = <T>(list: readonly T[], at: number): T => list[at % list.length] as T;

/** Members laid around the real ones: the first half in front, the rest behind. */
function object(own: string[], members: number[]): string {
  const extra = members.map((m) => pick(MEMBERS, m));
  const half = Math.ceil(extra.length / 2);
  const lines = [...extra.slice(0, half), ...own, ...extra.slice(half)];
  // A comment is no member: it gets no comma
  return `{\n${lines.map((l) => (l.startsWith('/') ? `  ${l}` : `  ${l},`)).join('\n')}\n}`;
}

function write(file: File): string {
  const first = file.stories[0]?.exportName ?? 'Primary';
  const noise = file.noise.map((n) => pick(NOISE, n).replaceAll('$S', first));
  const half = Math.ceil(noise.length / 2);
  const meta = object(
    [`title: ${literal(file.title)}`, `tags: [${file.tags.map((t) => `'${t}'`).join(', ')}]`],
    file.members,
  );
  const forms: Record<MetaForm, string> = {
    direct: `export default ${meta};`,
    named: `const meta = ${meta};\nexport default meta;`,
    asDefault: `const meta = ${meta};\nexport { meta as default };`,
    satisfies: `const meta = ${meta} satisfies object;\nexport default meta;`,
  };
  const stories = file.stories.map((s, i) => {
    const own = [
      ...(s.name === undefined ? [] : [`name: ${literal(s.name)}`]),
      ...(s.tags.length > 0 ? [`tags: [${s.tags.map((t) => `"${t}"`).join(', ')}]`] : []),
      ...(s.play ? ['play: async () => {}'] : []),
    ];
    return `export const ${s.exportName} = ${object(own, i === 0 ? file.members : [])};`;
  });
  return [...noise.slice(0, half), forms[file.form], ...stories, ...noise.slice(half)].join('\n\n');
}

const CHARS = ['a', 'B', '7', ' ', '/', "'", '"', '\\', '\n', '{', '}', ',', 'é', '日', '😀', '`'];
const text: Arbitrary<Text> = record({
  text: string({ unit: constantFrom(...CHARS), minLength: 1, maxLength: 8 }),
  quote: constantFrom<Quote>('single', 'double', 'escaped'),
});
const tags = uniqueArray(constantFrom('autodocs', '!dev', 'beta', 'v2'), { maxLength: 3 });
const stories: Arbitrary<Story[]> = uniqueArray(constantFrom(...Object.keys(NAMES)), {
  minLength: 1,
  maxLength: 4,
}).chain((names) =>
  array(record({ named: boolean(), name: text, tags, play: boolean() }), {
    minLength: names.length,
    maxLength: names.length,
  }).map((rest) =>
    names.map((exportName, i) => ({
      exportName,
      name: rest[i]?.named === true ? rest[i].name : undefined,
      tags: rest[i]?.tags ?? [],
      play: rest[i]?.play ?? false,
    })),
  ),
);
const files: Arbitrary<File> = record({
  title: text,
  tags,
  form: constantFrom<MetaForm>('direct', 'named', 'asDefault', 'satisfies'),
  stories,
  // Each at most once: several of them declare a name
  noise: uniqueArray(integer({ min: 0, max: NOISE.length - 1 }), { maxLength: 6 }),
  members: array(integer({ min: 0, max: MEMBERS.length - 1 }), { maxLength: 4 }),
});

const plain = (title: string, extra: Partial<File> = {}): File => ({
  title: { text: title, quote: 'single' },
  tags: ['autodocs'],
  form: 'direct',
  stories: [{ exportName: 'Primary', name: undefined, tags: [], play: false }],
  noise: [],
  members: [],
  ...extra,
});
const EDGES: File[] = [
  plain('Button'),
  ...NOISE.map((_, n) => plain('Button', { noise: [n] })),
  ...NOISE.map((_, n) => plain('Button', { noise: [n], form: 'named' })),
  ...MEMBERS.map((_, m) => plain('Button', { members: [m] })),
  ...MEMBERS.map((_, m) => plain('Button', { members: [m, m], form: 'asDefault' })),
  plain("It's"),
  plain(String.raw`a\b`),
  plain('two\nlines'),
  plain('café 日本 😀', { title: { text: 'café 日本 😀', quote: 'escaped' } }),
  plain('Button', { form: 'asDefault' }),
  plain('Button', { form: 'satisfies' }),
  plain('Button', {
    stories: [
      { exportName: 'A', name: { text: 'say "hi"', quote: 'double' }, tags: ['beta'], play: true },
      { exportName: 'WithIcon', name: undefined, tags: [], play: false },
    ],
    noise: [8, 9, 10],
  }),
];

oracle({
  law: 'For every story file, only its code decides the title, the tags and the stories',
  authority:
    'docs/api/csf.md (the index is read from the code without running it); Storybook reads the file with a parser, so comments, strings and JSX text never count',
  inputs: files,
  edges: EDGES,
  check: (file) => {
    const info = analyzeCsf(write(file), 'Button.stories.tsx', 'src/Button.stories.tsx');
    expect({
      title: info.ownTitle,
      tags: info.tags,
      stories: info.stories.map((s) => ({ exportName: s.exportName, name: s.name, tags: s.tags })),
    }).toEqual({
      title: file.title.text,
      tags: file.tags,
      stories: file.stories.map((s) => ({
        exportName: s.exportName,
        name: s.name?.text ?? NAMES[s.exportName] ?? '',
        tags: [...s.tags, ...(s.play ? ['play-fn'] : [])],
      })),
    });
    return Promise.resolve();
  },
});
