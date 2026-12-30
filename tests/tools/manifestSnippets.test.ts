import { describe, expect, test } from 'bun:test';

import { jsxSnippet, snippetImports, vueSnippet } from '../../src/server/manifest/snippets';
import { storyArgs } from '../../src/server/manifest/storySource';
import { docsSummary, vueApiDescription } from '../../src/server/manifest/text';

describe('JSX snippets', () => {
  const code = `
import { Button } from './Button';
const meta = { component: Button, args: { label: 'Save', size: 'md', onClick: fn() } };
export default meta;
export const Primary = {};
export const Big = { args: { size: 'lg', disabled: true } };
export const Spread = { args: { ...Big.args, label: 'Go' } };
export const Unknown = { args: { ...shared, label: 'Go' } };
export const Quote = { args: { label: 'Say "hi"' } };
export const Kids = { args: { children: 'Click me' } };
export const Node = { args: { children: <b>Bold</b> } };
export const Wide = { args: { label: 'A label that is long enough to wrap the attributes', title: 'And a title too' } };
export const Custom = {
  render: (args) => (
    <Button {...args} />
  ),
};
export const Plain = () => <Button label="Hi" />;
`;

  test('the meta args come first, the story overrides them in place', () => {
    expect(jsxSnippet(code, 'Primary', 'Button').snippet).toBe(
      'const Primary = () => <Button label="Save" size="md" onClick={fn()} />;',
    );
    expect(jsxSnippet(code, 'Big', 'Button').snippet).toBe(
      'const Big = () => <Button label="Save" size="lg" onClick={fn()} disabled />;',
    );
  });

  test('spreads of another story args are followed; others are reported', () => {
    expect(storyArgs(code, 'Spread').args.map((a) => a.key)).toEqual([
      'label',
      'size',
      'onClick',
      'disabled',
    ]);
    const unknown = jsxSnippet(code, 'Unknown', 'Button');
    expect(unknown.warning).toBe(
      'Incomplete snippet: `...shared` could not be resolved statically.',
    );
    expect(unknown.snippet).toContain('label="Go"');
  });

  test('strings with double quotes, children and long attribute lists', () => {
    expect(jsxSnippet(code, 'Quote', 'Button').snippet).toContain(`label={'Say "hi"'}`);
    expect(jsxSnippet(code, 'Kids', 'Button').snippet).toBe(
      'const Kids = () => (\n  <Button label="Save" size="md" onClick={fn()}>Click me</Button>\n);',
    );
    expect(jsxSnippet(code, 'Node', 'Button').snippet).toContain('{<b>Bold</b>}');
    expect(jsxSnippet(code, 'Wide', 'Button').snippet).toBe(
      [
        'const Wide = () => (',
        '  <Button',
        '    label="A label that is long enough to wrap the attributes"',
        '    size="md"',
        '    onClick={fn()}',
        '    title="And a title too"',
        '  />',
        ');',
      ].join('\n'),
    );
  });

  test('a story with its own render, or a function story, is shown as written', () => {
    expect(jsxSnippet(code, 'Custom', 'Button').snippet).toBe(
      'const Custom = (args) => (\n  <Button {...args} />\n);',
    );
    expect(jsxSnippet(code, 'Plain', 'Button').snippet).toBe(
      'const Plain = () => <Button label="Hi" />;',
    );
  });

  test('without a component there is no snippet', () => {
    expect(jsxSnippet('export default {};\nexport const A = {};', 'A', undefined)).toEqual({
      warning: 'No static snippet: the story has no component.',
    });
  });
});

describe('Vue snippets', () => {
  const code = `
import Table from './Table.vue';
export default { component: Table, args: { pageSize: 5, rows: rowsData, onSort: fn() } };
export const Default = {};
export const Empty = { args: { rows: [], title: 'Orders', striped: true, hint: undefined } };
export const OnlyFns = { args: { onSort: fn(), rows: rowsData, pageSize: undefined } };
export const Custom = { render: () => ({ template: '<div />' }) };
`;

  test('literal args become attributes sorted by name; arrays are declared', () => {
    expect(vueSnippet(code, 'Empty', { name: 'Table', from: './Table.vue' })).toEqual({
      snippet: [
        '<script lang="ts" setup>',
        "import Table from './Table.vue';",
        '',
        'const rows = [];',
        '</script>',
        '',
        '<template>',
        '  <Table :pageSize="5" :rows="rows" striped title="Orders" />',
        '</template>',
      ].join('\n'),
      warning: 'Incomplete snippet: `onSort: fn()` could not be resolved statically.',
    });
  });

  test('values that cannot be read are reported', () => {
    expect(vueSnippet(code, 'Default', { name: 'Table', from: './Table.vue' }).warning).toBe(
      'Incomplete snippet: `rows: rowsData`, `onSort: fn()` could not be resolved statically.',
    );
    expect(vueSnippet(code, 'OnlyFns', { name: 'Table', from: './Table.vue' })).toEqual({
      warning:
        'No static snippet: `rows: rowsData`, `onSort: fn()` could not be resolved statically.',
    });
    expect(vueSnippet(code, 'Custom', { name: 'Table', from: './Table.vue' }).snippet).toBe(
      undefined,
    );
    expect(vueSnippet(code, 'Default', undefined).snippet).toBe(undefined);
  });

  test('long attribute lists take one line each', () => {
    const src = `export default { component: M, args: { title: 'Publish this product to the store?', body: 'It shows up right away.' } };\nexport const A = {};`;
    expect(vueSnippet(src, 'A', { name: 'M', from: './M.vue' }).snippet).toContain(
      '  <M\n    body="It shows up right away."\n    title="Publish this product to the store?"\n  />',
    );
  });

  test('props and events as TypeScript', () => {
    expect(
      vueApiDescription('Button', {
        displayName: 'Button',
        description: '',
        props: {
          label: { required: true, description: 'Text', type: { name: 'string' } },
          size: {
            required: false,
            description: '',
            type: { name: 'enum', value: [{ value: "'sm'" }, { value: "'md'" }] },
            defaultValue: { value: "'md'" },
          },
        },
        events: { click: { description: '' }, 'update:value': { description: 'New value' } },
      }),
    ).toBe(
      [
        '## Props',
        '',
        '```',
        'export type ButtonProps = {',
        '  /** Text */',
        '  label: string;',
        "  /** @default 'md' */",
        "  size?: 'sm' | 'md';",
        '}',
        '```',
        '',
        '## Events',
        '',
        '```',
        'export type ButtonEvents = {',
        '  click: unknown[];',
        '  /** New value */',
        '  "update:value": unknown[];',
        '}',
        '```',
      ].join('\n'),
    );
  });
});

test('imports: only the names the snippets use, the component first, no type imports', () => {
  const code = [
    "import type { Meta } from '@soroe/soroe';",
    "import { fn, expect } from '@soroe/soroe/test';",
    "import Default, * as all from './lib';",
    'import { Button as B } from "./Button";',
  ].join('\n');
  expect(snippetImports(code, ['<B onClick={fn()} />'], 'B')).toBe(
    `import { Button as B } from "./Button";\nimport { fn } from '@soroe/soroe/test';`,
  );
  expect(snippetImports(code, ['<B x={all.y} d={Default} />'], 'B')).toContain(
    "import Default, * as all from './lib';",
  );
  expect(snippetImports(code, [], undefined)).toBe(undefined);
});

test("docs summaries: Storybook's rules, front matter left out", () => {
  expect(
    docsSummary(
      'import { Meta } from \'x\';\n\n<Meta title="A" />\n\n# Title\n\nSome <b>bold</b> {1 + 1} text.',
    ),
  ).toBe('# Title Some bold text.');
  expect(docsSummary('---\ntitle: Intro\n---\n# Hello')).toBe('# Hello');
  expect(docsSummary(`# ${'word '.repeat(30)}`)).toBe(`# ${'word '.repeat(17)}wor...`);
  expect(docsSummary("import x from 'y';\n<Meta />")).toBe(undefined);
});
