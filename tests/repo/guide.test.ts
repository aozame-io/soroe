/** Najimu で作り直しているガイド（site/docs.config.ts）の、部品が読むものがそろっているか */
import { describe, expect, test } from 'bun:test';
import { join, resolve } from 'node:path';

import { array, object, optional, parse, pipe, regex } from '#vendor/valibot.js';

import { OPEN_SOURCE, SAMPLES, THEMED } from '../../site/gallery';
import { aboutVideo, SHOTS } from '../../site/guide/images';
import { LOCALES } from '../../site/locales';
import { text } from '../../src/shared/model/text';

const root = resolve(import.meta.dir, '../..');
const LANGUAGES = ['', ...Object.keys(LOCALES)];

const Words = text('HomeText', { min: 1, max: 500 });
const Path = pipe(text('HomeLink', { min: 1, max: 200 }), regex(/^\//u));
const Home = object({
  hero: object({
    name: Words,
    text: Words,
    tagline: Words,
    actions: array(object({ theme: Words, text: Words, link: Path, target: optional(Words) })),
  }),
  features: array(object({ title: Words, details: Words, link: Path })),
});

describe('作り直しているガイド', () => {
  test.each(LANGUAGES)(
    'トップページの言葉の形が、Home.tsx の読むものと同じ（%s）',
    async (code) => {
      const markdown = await Bun.file(join(root, 'docs', code, 'index.md')).text();
      const yaml = /^---\n(?<yaml>[\s\S]*?)\n---\n/u.exec(markdown)?.groups?.['yaml'] ?? '';
      const { hero, features } = parse(Home, Bun.YAML.parse(yaml));
      expect(hero.actions).not.toBeEmpty();
      expect(features).not.toBeEmpty();
    },
  );

  test('部品が出す画像と動画がある', async () => {
    const files = [
      ...[...Object.values(SHOTS), ...LANGUAGES.map(aboutVideo)].map((path) => `docs/${path}`),
      ...[...OPEN_SOURCE, ...SAMPLES, ...THEMED].map(({ id }) => `site/gallery/${id}.jpg`),
    ];
    const lost = await Promise.all(
      files.map(async (file) => ((await Bun.file(join(root, file)).exists()) ? [] : [file])),
    );
    expect(lost.flat()).toEqual([]);
  });

  test('横のメニューの灰色が、カタログのサイドバーと同じ', async () => {
    const [guide, palette] = await Promise.all(
      ['site/guide/guide.css', 'scripts/vendor/palette.css'].map((file) =>
        Bun.file(join(root, file)).text(),
      ),
    );
    const light = /--soroe-bg: (?<color>#[\da-f]+);/u.exec(palette ?? '')?.groups?.['color'];
    expect(light).toBeDefined();
    expect(guide).toContain(`--g-side: light-dark(${light ?? ''},`);
  });
});
