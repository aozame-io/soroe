/** ショーケース（examples/showcase）の案内が、実際のストーリーと食い違わないか */
import { expect, test } from 'bun:test';
import { join, resolve } from 'node:path';

import { translations } from '../../examples/showcase/addons/try-this/translations';
import { team } from '../../examples/showcase/src/lib/tasks';
import { PAGE_TITLES } from '../../examples/showcase/src/pages/links';
import { loadConfig } from '../../src/config/config';
import { resolveStoryId } from '../../src/csf/storyLinks';
import { isRecord } from '../../src/guards';
import { buildIndex } from '../../src/indexer/indexer';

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
