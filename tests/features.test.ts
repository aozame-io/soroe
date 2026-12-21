import { describe, expect, test } from 'bun:test';

import { includeConditionalArg, mapArgs } from '../src/argTypes';
import type { ToManager } from '../src/client/channel';
import { createRecorder, EMPTY_STORY } from '../src/client/preview/recorder';
import { createContext, prepareStory, runBeforeEach } from '../src/compose';
import { combineTags, DEFAULT_TAGS } from '../src/csf';
import { analyzeCsf } from '../src/indexer';
import { selectStories } from '../src/runner';
import { sortEntries } from '../src/storySort';
import type { IndexEntry } from '../src/types';

const entry = (title: string, name: string, type: IndexEntry['type'] = 'story'): IndexEntry => ({
  id: `${title}--${name}`.toLowerCase().replaceAll(/[^a-z\d-]+/gu, '-'),
  title,
  name,
  exportName: name,
  importPath: './x.stories.ts',
  type,
  tags: [],
});

describe('storySort', () => {
  const entries = [
    entry('Components/Button', 'Primary'),
    entry('Components/Button', 'Docs', 'docs'),
    entry('Components/Badge', 'Zeta'),
    entry('Components/Badge', 'Alpha'),
    entry('Intro', 'Welcome', 'docs'),
    entry('Patterns/Login', 'Empty'),
  ];
  const names = (xs: IndexEntry[]): string[] => xs.map((e) => `${e.title}:${e.name}`);

  test('default: titles alphabetical, stories in file order, docs first', () => {
    expect(names(sortEntries(entries))).toEqual([
      'Components/Badge:Zeta',
      'Components/Badge:Alpha',
      'Components/Button:Docs',
      'Components/Button:Primary',
      'Intro:Welcome',
      'Patterns/Login:Empty',
    ]);
  });

  test('order with nested levels and a wildcard', () => {
    const sorted = sortEntries(entries, {
      order: ['Intro', '*', 'Components', ['Button', '*']],
      method: 'alphabetical',
    });
    expect(names(sorted)).toEqual([
      'Intro:Welcome',
      'Patterns/Login:Empty',
      'Components/Button:Docs',
      'Components/Button:Primary',
      'Components/Badge:Alpha',
      'Components/Badge:Zeta',
    ]);
  });

  test('names missing from an order without "*" go after the listed ones', () => {
    const sorted = sortEntries(entries, { order: ['Patterns'] });
    expect(names(sorted)).toEqual([
      'Patterns/Login:Empty',
      'Components/Badge:Zeta',
      'Components/Badge:Alpha',
      'Components/Button:Docs',
      'Components/Button:Primary',
      'Intro:Welcome',
    ]);
  });

  test('a title that is the start of another comes first', () => {
    const nested = [entry('Forms/Input', 'Basic'), entry('Forms', 'Input')];
    expect(names(sortEntries(nested))).toEqual(['Forms:Input', 'Forms/Input:Basic']);
    expect(names(sortEntries(nested.toReversed()))).toEqual(['Forms:Input', 'Forms/Input:Basic']);
    // a story of the parent and a child component differ one level below the title: by name
    const parent = [entry('Forms/Zed', 'Basic'), entry('Forms', 'Alpha')];
    expect(names(sortEntries(parent))).toEqual(['Forms:Alpha', 'Forms/Zed:Basic']);
  });

  test('stories of one component keep file order unless alphabetical', () => {
    const badge = entries.filter((e) => e.title === 'Components/Badge');
    expect(names(sortEntries(badge, { method: 'alphabetical' }))).toEqual([
      'Components/Badge:Alpha',
      'Components/Badge:Zeta',
    ]);
    expect(names(sortEntries(badge, { method: 'configure' }))).toEqual([
      'Components/Badge:Zeta',
      'Components/Badge:Alpha',
    ]);
  });

  test('a compare function', () => {
    const sorted = sortEntries(entries, (a, b) => b.title.localeCompare(a.title));
    expect(sorted[0]?.title).toBe('Patterns/Login');
  });
});

describe('argTypes if / mapping', () => {
  test('conditions on args and globals', () => {
    const args = { outlined: true, size: 'lg', label: undefined };
    expect(includeConditionalArg({}, args, {})).toBe(true);
    expect(includeConditionalArg({ if: { arg: 'outlined' } }, args, {})).toBe(true);
    expect(includeConditionalArg({ if: { arg: 'outlined', truthy: false } }, args, {})).toBe(false);
    expect(includeConditionalArg({ if: { arg: 'size', eq: 'lg' } }, args, {})).toBe(true);
    expect(includeConditionalArg({ if: { arg: 'size', eq: 'sm' } }, args, {})).toBe(false);
    expect(includeConditionalArg({ if: { arg: 'size', neq: 'lg' } }, args, {})).toBe(false);
    expect(includeConditionalArg({ if: { arg: 'size', neq: 'sm' } }, args, {})).toBe(true);
    // eq / neq compare by value, so a falsy match still counts
    expect(
      includeConditionalArg({ if: { arg: 'outlined', eq: false } }, { outlined: false }, {}),
    ).toBe(true);
    expect(includeConditionalArg({ if: { arg: 'label', exists: true } }, args, {})).toBe(false);
    expect(
      includeConditionalArg({ if: { global: 'theme', eq: 'dark' } }, args, { theme: 'dark' }),
    ).toBe(true);
    expect(
      includeConditionalArg({ if: { global: 'theme', eq: 'dark' } }, args, { theme: 'light' }),
    ).toBe(false);
  });

  test('mapping replaces option keys (also inside arrays)', () => {
    const argTypes = { icon: { mapping: { Star: '★', Heart: '♥' } }, tags: { mapping: { A: 1 } } };
    expect(mapArgs({ icon: 'Star', tags: ['A', 'B'], other: 'Star' }, argTypes)).toEqual({
      icon: '★',
      tags: [1, 'B'],
      other: 'Star',
    });
  });

  test('createContext passes mapped args to the story', () => {
    const prepared = prepareStory(
      'S',
      { args: { icon: 'Star' } },
      {
        title: 'T',
        argTypes: { icon: { options: ['Star'], mapping: { Star: '★' } } },
      },
    );
    const ctx = createContext(prepared, prepared.initialArgs, {}, {} as HTMLElement);
    expect(ctx.args['icon']).toBe('★');
    expect(prepared.initialArgs['icon']).toBe('Star');
  });
});

describe('beforeEach', () => {
  test('runs preview → meta → story hooks and cleans up in reverse', async () => {
    const log: string[] = [];
    const hook = (name: string) => () => {
      log.push(name);
      return () => {
        log.push(`cleanup ${name}`);
      };
    };
    const prepared = prepareStory(
      'S',
      { beforeEach: hook('story') },
      { title: 'T', beforeEach: [hook('meta')] },
      { beforeEach: hook('preview') },
    );
    const cleanup = await runBeforeEach(
      prepared,
      createContext(prepared, {}, {}, {} as HTMLElement),
    );
    await cleanup();
    expect(log).toEqual([
      'preview',
      'meta',
      'story',
      'cleanup story',
      'cleanup meta',
      'cleanup preview',
    ]);
  });
});

describe('test runner', () => {
  test('story-level tags are indexed and !test skips', () => {
    const code = `export default { title: 'A', tags: ['beta'] };
export const One = { tags: ['!test'] };
export const Two = {};`;
    const info = analyzeCsf(code, 'a.stories.ts', 'a.stories.ts');
    expect(info.stories.map((s) => s.tags)).toEqual([['!test'], []]);
    // In the index, tags are already combined as in Storybook: defaults dev + test, `!test` removes test.
    const one = { ...entry('A', 'One'), tags: combineTags(...DEFAULT_TAGS, 'beta', '!test') };
    const two = { ...entry('A', 'Two'), tags: combineTags(...DEFAULT_TAGS, 'beta') };
    expect(one.tags).toEqual(['dev', 'manifest', 'beta']);
    expect(selectStories([one, two, entry('A', 'Docs', 'docs')])).toEqual({
      run: [two],
      skipped: 1,
    });
    expect(selectStories([one, two], 'nothing')).toEqual({ run: [], skipped: 0 });
  });

  test('recorder turns preview messages into a result', () => {
    const r = createRecorder();
    const send = (msg: ToManager): void => {
      r.record(msg);
    };
    send({ type: 'storyRendered', id: 'a', ms: 3 });
    expect(r.result('a')).toMatchObject({ status: 'passed', ms: 3 });

    send({ type: 'playStatus', id: 'a', status: 'failed', steps: [], error: 'boom' });
    expect(r.result('a')).toMatchObject({ status: 'failed', error: 'boom' });

    const violation = { id: 'image-alt', impact: 'critical', help: 'alt', helpUrl: '', nodes: [] };
    send({ type: 'a11yResults', id: 'b', mode: 'todo', violations: [violation] });
    expect(r.result('b').status).toBe('passed');
    send({ type: 'a11yResults', id: 'b', mode: 'error', violations: [violation] });
    expect(r.result('b').status).toBe('failed');

    r.reset('b');
    expect(r.result('b')).toMatchObject({ status: 'passed', a11y: [] });

    r.renderedNothing('c');
    expect(r.result('c')).toMatchObject({ status: 'failed', error: EMPTY_STORY });
    // a render error says more than "nothing on the page"
    send({ type: 'storyError', id: 'd', message: 'boom' });
    r.renderedNothing('d');
    expect(r.result('d').error).toBe('boom');
  });
});

describe('story globals', () => {
  test('meta and story globals override the toolbar values the story sees', () => {
    const prepared = prepareStory(
      'Dark',
      { globals: { theme: 'dark' } },
      { title: 'T', globals: { theme: 'light', locale: 'ja' } },
    );
    expect(prepared.storyGlobals).toEqual({ theme: 'dark', locale: 'ja' });
    const ctx = createContext(prepared, {}, { theme: 'light', grid: true }, {} as HTMLElement);
    expect(ctx.globals).toEqual({ theme: 'dark', grid: true, locale: 'ja' });
  });

  test('stories without globals see the toolbar values unchanged', () => {
    const prepared = prepareStory('S', {}, { title: 'T' });
    expect(prepared.storyGlobals).toEqual({});
    expect(createContext(prepared, {}, { theme: 'light' }, {} as HTMLElement).globals).toEqual({
      theme: 'light',
    });
  });
});
