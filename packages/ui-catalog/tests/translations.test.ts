/** What the catalog says of itself is there in Japanese and Chinese, with nothing missing or left over. */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { loadConfig } from '../../../src/config/config';
import { buildIndex } from '../../../src/indexer/indexer';
import { collectManifest } from '../../../src/manifest/build';
import { GROUPS } from '../docs/componentList';
import { COMPONENT_TITLES } from '../docs/componentTitles';
import { NAMES } from '../texts/labels';
import { TITLES } from '../texts/titles';
import { DESCRIPTIONS, sectionsOf, translate } from '../texts/translate';

const catalog = join(import.meta.dir, '..');
const config = await loadConfig(catalog);
const { index } = await buildIndex(config);
const entries = Object.values(index.entries);
const { components } = await collectManifest(config, index, () => true);

/** Names of components are names in the code. */
const isCode = (text: string): boolean =>
  components.some((c) => c.id.endsWith(`-${text.toLowerCase()}`));
const words = new Set(entries.flatMap((e) => e.title.split('/')).filter((part) => !isCode(part)));
const names = new Set(entries.map((e) => e.name));
const described = [
  ...components.map((c) => [c.id, c.description] as const),
  ...components.flatMap((c) => c.stories.map((s) => [s.id, s.description] as const)),
].flatMap(([id, text]) => (text === undefined || text === '' ? [] : [id]));

describe.each(['ja', 'zh'])('%s', (language) => {
  const say = (kind: string, id: string, text: string) =>
    translate({ kind, id, text }, { globals: { locale: language } });

  test('titles and names of stories', () => {
    expect(Object.keys(TITLES[language] ?? {}).toSorted()).toEqual([...words].toSorted());
    expect(Object.keys(NAMES[language] ?? {}).toSorted()).toEqual([...names].toSorted());
  });

  test('descriptions of components and stories', () => {
    expect(described.length).toBeGreaterThan(60);
    expect(Object.keys(DESCRIPTIONS[language] ?? {}).toSorted()).toEqual(described.toSorted());
    expect(Object.values(DESCRIPTIONS[language] ?? {})).not.toContain('');
    expect(say('component', 'components-button', '')).toBe(
      DESCRIPTIONS[language]?.['components-button'],
    );
  });

  test('descriptions of props', () => {
    const texts = components.flatMap((c) =>
      Object.values(c.reactDocgenTypescript?.props ?? {}).map((prop) => prop.description),
    );
    // Those that are only code, a default such as `Close`, are the same in every language
    const missing = texts.filter(
      (text) =>
        /\s/u.test(text.replaceAll(/`[^`]*`/gu, '').trim()) && say('arg', '', text) === undefined,
    );
    expect(texts.length).toBeGreaterThan(100);
    expect([...new Set(missing)]).toEqual([]);
  });

  test('docs pages: the same samples, tables and headings as in English', async () => {
    const pages = await Array.fromAsync(new Bun.Glob('*.mdx').scan(join(catalog, 'docs')));
    expect(pages.length).toBe(4);
    const shape = (text: string) => ({
      headings: text.match(/^#+ /gmu),
      blocks: text.match(/^(?:<(?!Meta)\w+|\{\w+\('[^']*')/gmu),
      links: text.match(/\?path=[^)]+/gu)?.toSorted(),
    });
    const read = (file: string) => Bun.file(join(catalog, 'docs', file)).text();
    await Promise.all(
      pages.map(async (page) => {
        const english = await read(page);
        const translation = await read(join(language, page));
        expect({ page, ...shape(translation) }).toEqual({ page, ...shape(english) });
        expect(english).toContain('export const translations = { ja: Ja, zh: Zh };');
      }),
    );
  });
});

test('English is what the stories say', () => {
  const globals = { locale: 'en-US' };
  expect(translate({ kind: 'title', id: '', text: 'Icons' }, { globals })).toBeUndefined();
  expect(translate({ kind: 'story', id: 'icons--all', text: '' }, { globals })).toBeUndefined();
});

test('sections of a translation go by their heading', () => {
  expect(sectionsOf('Intro\n\n## a--b\n\nOne\n\n- two\n\n## c\n\nThree\n')).toEqual({
    'a--b': 'One\n\n- two',
    c: 'Three',
  });
});

test('the list of components is in Japanese and Chinese', () => {
  const titles = Object.values(GROUPS).flatMap((parts) => parts.map((part) => part.title));
  for (const translated of Object.values(COMPONENT_TITLES))
    expect(Object.keys(translated).toSorted()).toEqual(titles.toSorted());
});
