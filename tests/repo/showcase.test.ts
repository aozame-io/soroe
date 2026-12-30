/** ショーケース（examples/showcase）の案内が、実際のストーリーと食い違わないか */
import { expect, test } from 'bun:test';
import { join, resolve } from 'node:path';

import { soroeTokens } from '../../examples/apps/shared/soroeTheme';
import { docsTexts } from '../../examples/showcase/.soroe/docsTexts';
import { inWordsOf, sampleTexts } from '../../examples/showcase/.soroe/sampleTexts';
import { translations } from '../../examples/showcase/addons/try-this/translations';
import { team } from '../../examples/showcase/src/lib/tasks';
import { PAGE_TITLES } from '../../examples/showcase/src/pages/links';
import { componentDocs } from '../../src/compile/docgen/react';
import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import { csfMeta, unwrapFactory } from '../../src/shared/csf/factoryTags';
import { resolveStoryId } from '../../src/shared/csf/storyLinks';
import { isRecord } from '../../src/shared/guards';

const root = resolve(import.meta.dir, '../../examples/showcase');

/** `parameters.tryThis` に出る文。CSF ファクトリーのストーリーは、まとめた後のものから読む */
function textsOf(value: unknown): string[] {
  if (!isRecord(value)) return [];
  const { composed, parameters } = value;
  if (isRecord(composed)) return textsOf(composed);
  const guide = isRecord(parameters) ? parameters['tryThis'] : undefined;
  if (!isRecord(guide)) return [];
  const steps: unknown[] = Array.isArray(guide['steps']) ? guide['steps'] : [];
  return [guide['feature'], ...steps].map(String);
}

test('「試してみよう」の文には日本語と中国語があり、使わなくなった訳も残っていない', async () => {
  const files = await Array.fromAsync(new Bun.Glob('src/**/*.stories.tsx').scan(root));
  const modules = await Promise.all(
    files.map(async (file): Promise<unknown> => import(join(root, file))),
  );
  const used = new Set([
    // パネル自身の文（addons/try-this/manager.ts）
    'Try this',
    'Read the docs',
    'Nothing special here: open Controls and play.',
    ...modules.flatMap((m) => (isRecord(m) ? Object.values(m).flatMap(textsOf) : [])),
  ]);
  Object.values(translations).forEach((texts) => {
    expect(Object.keys(texts).toSorted()).toEqual([...used].toSorted());
  });
});

test('一覧は案内のページから始まり、部品、画面、検査の見本の順に並ぶ', async () => {
  const { index } = await buildIndex(await loadConfig(root));
  const titles = Object.values(index.entries).map((entry) => entry.title);
  expect(titles[0]).toBe('Guide/Welcome');
  expect([...new Set(titles.map((title) => title.split('/')[0]))]).toEqual([
    'Guide',
    'Components',
    'Pages',
    'Quality',
  ]);
});

/** ドキュメントのページで訳す文。説明は id、引数の説明と選択肢の名前は英語の文 */
async function docsKeys(): Promise<string[]> {
  const { index } = await buildIndex(await loadConfig(root));
  const entries = Object.values(index.entries);
  const sources = await Array.fromAsync(new Bun.Glob('src/**/*.tsx').scan(root));
  const docs = await Promise.all(
    sources.map(async (file) => componentDocs(await Bun.file(join(root, file)).text(), file)),
  );
  const described = entries.filter((e) => e.type === 'story' && e.description !== undefined);
  const pages = entries.filter((e) => e.type === 'docs' && !e.title.startsWith('Guide/'));
  const ofPages = await Promise.all(
    pages.map(async ({ id, title }) => {
      const story = entries.find((e) => e.type === 'story' && e.title === title);
      const mod: unknown = await import(join(root, story?.importPath ?? ''));
      const meta = unwrapFactory(isRecord(mod) ? csfMeta(mod) : undefined);
      const { component, argTypes } = isRecord(meta) ? meta : {};
      const name = typeof component === 'function' ? component.name : undefined;
      const doc = docs.flat().find((d) => d.info.displayName === name);
      const types = isRecord(argTypes) ? Object.values(argTypes) : [];
      const props = Object.values(doc?.info.props ?? {}).map((prop) => prop.description);
      const labels = types.flatMap((type) => {
        const control = isRecord(type) ? type['control'] : undefined;
        const named = isRecord(control) ? control['labels'] : undefined;
        return isRecord(named) ? Object.values(named).map(String) : [];
      });
      const headings = types.flatMap((type) => {
        const table = isRecord(type) ? type['table'] : undefined;
        const { category } = isRecord(table) ? table : {};
        return typeof category === 'string' ? [category] : [];
      });
      return [[id.replace(/--.*$/u, '')], props, labels, headings].flat();
    }),
  );
  const keys = ['On this page', ...described.map((e) => e.id), ...ofPages.flat()];
  return [...new Set(keys)].filter((key) => key !== '');
}

test('ドキュメントのページの説明には日本語と中国語があり、使わなくなった訳も残っていない', async () => {
  const keys = await docsKeys();
  expect(keys.length).toBeGreaterThan(40);
  Object.values(docsTexts).forEach((texts) => {
    expect(Object.keys(texts).toSorted()).toEqual(keys.toSorted());
  });
});

/** ストーリーの引数に入れた見本の文。データの列（tasks・members など）はアプリの訳が受け持つ */
function samplesOf(annotations: unknown): string[] {
  const { args } = isRecord(annotations) ? annotations : {};
  if (!isRecord(args)) return [];
  const { label, title, appName, value, audience, action } = args;
  const inAction = isRecord(action) ? action['label'] : undefined;
  return [label, title, appName, value, audience, inAction]
    .flat()
    .filter((text) => typeof text === 'string')
    .filter((text) => /[a-z]/iu.test(text));
}

test('引数の見本の文には日本語と中国語があり、使わなくなった訳も残っていない', async () => {
  const files = await Array.fromAsync(new Bun.Glob('src/**/*.stories.tsx').scan(root));
  const modules = await Promise.all(
    files.map(async (file): Promise<unknown> => import(join(root, file))),
  );
  const samples = modules.flatMap((mod) =>
    isRecord(mod)
      ? [csfMeta(mod), ...Object.values(mod)].map(unwrapFactory).flatMap(samplesOf)
      : [],
  );
  Object.values(sampleTexts).forEach((texts) => {
    expect(Object.keys(texts).toSorted()).toEqual([...new Set(samples)].toSorted());
  });
});

test('見本の文だけが訳になり、書き換えた文と、文でない値はそのまま', () => {
  const ja = sampleTexts['ja'] ?? {};
  const day = new Date(0);
  const icon = { $$typeof: Symbol.for('react.element'), type: 'svg', label: 'Save' };
  const args = { label: 'Save', own: 'Save it', list: ['Free plan', 3], action: { label: 'Save' } };
  expect(inWordsOf(ja, args)).toEqual({
    label: '保存',
    own: 'Save it',
    list: ['無料プラン', 3],
    action: { label: '保存' },
  });
  expect(inWordsOf(ja, day)).toBe(day);
  expect(inWordsOf(ja, icon)).toBe(icon);
});

test('案内のページのリンクは、あるストーリーかページを指す', async () => {
  const { index } = await buildIndex(await loadConfig(root));
  const pages = await Array.fromAsync(new Bun.Glob('src/docs/*.mdx').scan(root));
  const texts = await Promise.all(pages.map((page) => Bun.file(join(root, page)).text()));
  const linked = texts.flatMap((text) =>
    [...text.matchAll(/\?path=\/(?:story|docs)\/(?<id>[\w-]+)/gu)].map((m) => m.groups?.['id']),
  );
  expect(linked.length).toBeGreaterThan(20);
  expect(linked.filter((id) => id === undefined || !(id in index.entries))).toEqual([]);
});

test('アプリのメニュー・タスク・チームの人から開く先のストーリーがある', async () => {
  const { index } = await buildIndex(await loadConfig(root));
  const targets = [
    ...Object.values(PAGE_TITLES).map((title) => ({ title, name: 'Default' })),
    ...team.map(({ name }) => ({ title: 'Pages/Member', name })),
    { title: 'Pages/Task', name: 'Details' },
  ];
  const entries = Object.values(index.entries);
  expect(targets.filter((target) => resolveStoryId(entries, target) === undefined)).toEqual([]);
});

test('ショーケースのテーマは、Soroe の画面と同じ色と大きさを使う', async () => {
  const palette = await Bun.file(join(root, '../../scripts/vendor/palette.css')).text();
  // いちばん下が、はじめの状態のオフホワイト
  const written = (name: string) =>
    [...palette.matchAll(new RegExp(String.raw`--soroe-${name}: (?<color>#\w+);`, 'gu'))].at(-1)
      ?.groups?.['color'];
  const { accent, border, success, warning, danger } = soroeTokens;
  Object.entries({ accent, border, success, warning, danger }).forEach(([name, color]) => {
    expect(color).toMatchObject({ light: written(name) ?? 'not in palette.css' });
  });
  const sizes = await Bun.file(join(root, '../../scripts/vendor/sizes.css')).text();
  const px = (name: string) =>
    Number(new RegExp(String.raw`--soroe-${name}: (?<px>\d+)px;`, 'u').exec(sizes)?.groups?.['px']);
  const { controlHeight, fontSize, headingSize } = soroeTokens;
  expect({ controlHeight, fontSize, headingSize }).toEqual({
    controlHeight: px('control-m'),
    fontSize: px('text-m'),
    headingSize: px('text-xl'),
  });
});
