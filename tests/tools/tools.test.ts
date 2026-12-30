import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { array } from '#vendor/valibot.js';

import { runTools } from '../../src/server/tools/cli';
import { formatComponent, formatList, formatStory } from '../../src/server/tools/format';
import { argProblems, type Tool } from '../../src/server/tools/toolset';
import { Table } from '../../src/shared/model/lists';
import { Word } from '../../src/shared/model/names';
import { nearest } from '../../src/shared/model/text';
import { type Component, loadCatalog } from '../../src/shared/published/load';
import { pick } from '../support/helpers';

const fixture = join(import.meta.dir, '../fixtures/manifest');
const work = await mkdtemp(join(tmpdir(), 'soroe-tools-'));
afterAll(() => rm(work, { recursive: true, force: true }));

let calls = 0;
/** Runs `soroe tools …` on the fixture catalog; returns the exit code and what it printed. */
async function tools(...args: string[]): Promise<{ code: number; out: string }> {
  calls += 1;
  const output = join(work, `out-${String(calls)}.txt`);
  const code = await runTools([...args, '--cwd', fixture, '-o', output]);
  const out = await Bun.file(output).text();
  return { code, out: out.trimEnd() };
}

describe('soroe tools', () => {
  test('without a toolset, lists every tool', async () => {
    const { code, out } = await tools();
    expect(code).toBe(0);
    expect(out).toContain('docs list');
    expect(out).toContain('docs show-story');
  });

  test('a toolset or tool that does not exist fails with the ones that do', async () => {
    const set = await tools('nope');
    expect(set.code).toBe(1);
    expect(set.out).toContain('- `docs`');
    const tool = await tools('docs', 'nope');
    expect(tool.code).toBe(1);
    expect(tool.out).toContain('- `show-story`');
    const set2 = await tools('docs');
    expect(set2.out).toContain('docs show-story');
    const help = await tools('docs', 'show', '--help');
    expect(help.out).toContain('`--id` (string, required)');
  });

  test('docs list: components with summaries, their stories on request, docs pages', async () => {
    const { code, out } = await tools('docs', 'list');
    expect(code).toBe(0);
    expect(out).toBe(
      [
        '# Components',
        '',
        '- Button (components-button): Clickable action',
        '',
        '# Docs',
        '',
        '- Guides/Introduction (guides-introduction--docs): # Introduction Welcome to the catalog.',
      ].join('\n'),
    );
    const withIds = await tools('docs', 'list', '--withStoryIds', 'true');
    expect(withIds.out).toContain('  - Primary (components-button--primary)');
    expect(withIds.out).not.toContain('Hidden');
  });

  test('docs show: props, the first 3 stories with code, the rest by id, attached docs', async () => {
    const { code, out } = await tools('docs', 'show', '--id', 'components-button');
    expect(code).toBe(0);
    expect(out).toStartWith('# Button\n\nID: components-button\n\nButtons start an action.');
    expect(out).toContain('> **Since:** 1.0');
    expect(out).toContain('  /** The text on the button. */\n  label: string;');
    expect(out).toContain('  variant?: "primary" | "secondary" = \'secondary\';');
    expect(out).toContain('Story ID: components-button--primary\n\nThe default look.');
    expect(out).toContain('- Row (components-button--row)');
    expect(out).toContain('with the bunx soroe tools docs show-story tool');
    expect(out).toContain('## Docs\n\n### Docs');
  });

  test('docs show: a docs page; an unknown id suggests close ones', async () => {
    const page = await tools('docs', 'show', '--id', 'guides-introduction--docs');
    expect(page.out).toStartWith('# Guides/Introduction\n\n');
    const missing = await tools('docs', 'show', '--id', 'button');
    expect(missing.code).toBe(1);
    expect(missing.out).toContain('- Button: bunx soroe tools docs show --id components-button');
    const none = await tools('docs', 'show', '--id', 'zzz');
    expect(none.out).toBe(
      'Component or Docs Entry not found: "zzz". Use the bunx soroe tools docs list tool to see available components and documentation entries.',
    );
  });

  test('docs show-story: by story id, or by component id and story name', async () => {
    const byId = await tools('docs', 'show-story', '--storyId', 'components-button--disabled');
    expect(byId.code).toBe(0);
    expect(byId.out).toStartWith("# Button - Disabled\n\n```\nimport { Button } from './Button';");
    const byName = await tools(
      'docs',
      'show-story',
      '--componentId',
      'components-button',
      '--storyName',
      'Long',
    );
    expect(byName.out).toContain('label={longLabel}');
    const missing = await tools('docs', 'show-story', '--storyId', 'components-button--nope');
    expect(missing.code).toBe(1);
    expect(missing.out).toContain('Available stories: Primary (components-button--primary)');
    const neither = await tools('docs', 'show-story');
    expect(neither.out).toStartWith('Provide either `storyId`');
  });

  test('--json prints the data, --input passes arguments, bad arguments are listed', async () => {
    const json = await tools('docs', 'show', '--input', '{"id":"components-button"}', '--json');
    const data: unknown = JSON.parse(json.out);
    expect(pick(data, 'entry', 'kind')).toBe('component');
    expect(pick(data, 'entry', 'component', 'import')).toContain("from './Button'");
    const bad = await tools('docs', 'show', '--id', 'x', '--bogus', '1');
    expect(bad.code).toBe(1);
    expect(bad.out).toContain('- Unknown flag `--bogus`.');
    expect(bad.out).toContain('Valid flags: `--id`, `--storybookId`.');
    const required = await tools('docs', 'show');
    expect(required.out).toContain('- `id`: required');
    const bare = await tools('docs', 'list', 'extra');
    expect(bare.out).toStartWith('Unexpected argument `extra`.');
  });
});

test('loadCatalog also reads manifests with everything inline (no $ref)', async () => {
  const files = new Map([
    [
      'manifests/components.json',
      JSON.stringify({
        v: 0,
        components: {
          card: {
            id: 'card',
            name: 'Card',
            import: "import { Card } from 'ui';",
            stories: [{ id: 'card--basic', name: 'Basic', snippet: '<Card />' }],
          },
        },
      }),
    ],
  ]);
  const catalog = await loadCatalog((path) => Promise.resolve(files.get(path)));
  expect(catalog.docs).toEqual([]);
  expect(catalog.components[0]?.stories[0]?.snippet).toBe('<Card />');
  expect(catalog.components[0]?.import).toBe("import { Card } from 'ui';");
});

describe('docs output for other manifests', () => {
  const vue: Component = {
    id: 'table',
    name: 'Table',
    apiDescription: '## Props\n\n```\nexport type TableProps = { rows: number };\n```',
    stories: [
      { id: 'table--basic', name: 'Basic', snippet: '<Table />' },
      { id: 'table--live', name: 'Live', description: 'Fetches rows.' },
    ],
  };
  const generic: Component = {
    id: 'list',
    name: 'List',
    reactComponentMeta: {
      typeParams: 'T',
      props: {
        items: { required: true, type: { name: 'T[]', declared: 'T[]' } },
        odd: 'not a prop',
      },
    },
    stories: [],
  };

  test('a Vue component shows its API text; a story without code says so', () => {
    expect(formatComponent(vue, 'docs-show-story')).toContain('export type TableProps');
    const live = vue.stories[1];
    if (live === undefined) throw new Error('no story');
    expect(formatStory(vue, live)).toBe(
      '# Table - Live\n\nStory ID: table--live\n\nFetches rows.\n\nNo code snippet was extracted for this story.',
    );
  });

  test('generic props keep their declared type', () => {
    const out = formatComponent(generic, 'docs-show-story');
    expect(out).toContain('export interface Props<T> {\n  items: T[];\n  odd: any;\n}');
  });

  test('an empty catalog says how components get listed', () => {
    expect(formatList({ components: [], docs: [] }, false)).toStartWith('No components');
  });
});

test('show-story errors name the missing component or story', async () => {
  const noComponent = await tools(
    'docs',
    'show-story',
    '--componentId',
    'nope',
    '--storyName',
    'A',
  );
  expect(noComponent.out).toStartWith('Component not found: "nope".');
  const noStoryId = await tools('docs', 'show-story', '--storyId', 'nope--a');
  expect(noStoryId.out).toStartWith('Story not found: "nope--a".');
  const noName = await tools(
    'docs',
    'show-story',
    '--componentId',
    'components-button',
    '--storyName',
    'Nope',
  );
  expect(noName.out).toStartWith('Story "Nope" not found for component "components-button".');
});

test('bad --input, flag values of the wrong type and broken manifests fail', async () => {
  const input = await tools('docs', 'list', '--input', '[1]');
  expect(input.out).toBe('`--input` must be a JSON object.');
  const port = await tools('docs', 'list', '--port', '6006x');
  expect(port.out).toBe('`--port` takes a whole number from 0 to 65535 (got "6006x").');
  const flag = await tools('docs', 'list', '--withStoryIds', 'yes');
  expect(flag.out).toContain('- `withStoryIds`: expected boolean, got "yes"');
  const broken = loadCatalog(() => Promise.resolve('{'));
  await expect(broken).rejects.toThrow('manifests/components.json is not valid JSON');
});

test('argProblems checks each argument type', () => {
  const tool: Tool = {
    name: 't',
    title: 'T',
    description: () => '',
    args: {
      n: { type: 'integer', model: nearest('N', { min: 0, max: 9, or: 0 }), description: '' },
      list: { type: 'array', model: array(Word), description: '' },
      obj: { type: 'object', model: Table, description: '' },
    },
    run: () => Promise.resolve({ ok: true, markdown: '', data: undefined }),
  };
  expect(argProblems(tool, { n: 2, list: [], obj: {} })).toEqual([]);
  expect(argProblems(tool, { n: 1.5, list: {}, obj: [] })).toHaveLength(3);
  expect(argProblems(tool, { list: ['a', 'x'.repeat(1001)] })).toEqual([
    '- `list[1]`: it has 1001 characters, at most 1000 are allowed',
  ]);
});

test('loadCatalog leaves out what does not fit, and keeps the rest', async () => {
  const button = {
    id: 'button',
    name: 5,
    description: ['no text'],
    odd: { kept: true },
    jsDocTags: { since: '1.0' },
    error: { message: 'no props' },
    subcomponents: { Icon: { name: 'Icon', error: { name: 'Lost' } } },
    stories: [{ id: 'button--a' }, { id: 'button--b', name: 'B', snippet: 1 }],
    docs: { page: { id: 'button--docs', content: 'Text' } },
  };
  const files = new Map([
    [
      'manifests/components.json',
      JSON.stringify({ components: { button, nameless: { name: 'X' } } }),
    ],
  ]);
  const { components } = await loadCatalog((path) => Promise.resolve(files.get(path)));
  expect(components).toEqual([
    {
      id: 'button',
      name: 'button',
      odd: { kept: true },
      jsDocTags: { since: ['1.0'] },
      error: { name: 'Error', message: 'no props' },
      subcomponentNames: ['Icon'],
      subcomponents: { Icon: { name: 'Icon' } },
      stories: [{ id: 'button--b', name: 'B' }],
      docs: { 'button--docs': { id: 'button--docs', name: 'button--docs', content: 'Text' } },
    },
  ]);
});
