/** The review weight of a pull request's changes (scripts/ci/prRisk.ts, .claude/skills/pr-review-notes). */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  band,
  CHECKED,
  impactOf,
  type Item,
  LIKELIHOOD,
  main,
  parseItems,
  parseNumstat,
  riskMarkdown,
  scoreItem,
  withLeftovers,
} from '../../scripts/ci/prRisk';

const work = await mkdtemp(join(tmpdir(), 'soroe-pr-risk-'));
afterAll(() => rm(work, { recursive: true, force: true }));

const item = (more: Partial<Item> = {}): Item => ({
  title: 'A change',
  files: ['src/server/coverage/report.ts'],
  likelihood: 'local',
  checked: 'both',
  ...more,
});

describe('impact comes from where the file is', () => {
  test.each([
    ['tests/runner/x.test.ts', 0.1],
    ['packages/addon-a11y/tests/x.ts', 0.1],
    ['src/server/coverage/report.test.ts', 0.1],
    ['.github/workflows/release.yml', 1],
    ['scripts/release/releasePackages.ts', 1],
    ['package.json', 1],
    ['packages/addon-a11y/package.json', 1],
    ['examples/react/package.json', 0.2],
    ['src/server/dev/server.ts', 1],
    ['src/compile/frameworks/nuxt/index.ts', 0.4],
    ['packages/addon-a11y/src/index.ts', 0.4],
    ['src/server/coverage/report.ts', 0.7],
    ['.github/workflows/ci.yml', 0.4],
    ['bun.lock', 0.4],
    ['docs/faq.md', 0.2],
    ['scripts/site.ts', 0.2],
    ['README.md', 0.2],
  ])('%s → %d', (file, score) => {
    expect(impactOf(file)[0]).toBe(score);
  });
});

describe('score', () => {
  test('is impact × the mean of the two chosen levels, to two places', () => {
    expect(scoreItem(item()).score).toBe(0.21);
    expect(scoreItem(item({ likelihood: 'wide', checked: 'none' })).score).toBe(0.63);
    expect(
      scoreItem(
        item({ files: ['scripts/release/release.ts'], likelihood: 'wide', checked: 'none' }),
      ).score,
    ).toBe(0.9);
  });

  test('takes the widest reach among the files, and none without files', () => {
    const scored = scoreItem(item({ files: ['tests/a.test.ts', 'package.json', 'docs/a.md'] }));
    expect(scored.impact).toBe(1);
    expect(scoreItem(item({ files: [] }))).toMatchObject({ impact: 0, score: 0 });
  });

  test('stays within 0 and 1 and never falls when a level gets worse', () => {
    const likelihoods = Object.keys(LIKELIHOOD) as (keyof typeof LIKELIHOOD)[];
    const checks = Object.keys(CHECKED) as (keyof typeof CHECKED)[];
    likelihoods.forEach((likelihood, l) => {
      checks.forEach((checked, c) => {
        const { score } = scoreItem(item({ likelihood, checked }));
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(1);
        const worse = likelihoods[l + 1];
        if (worse !== undefined)
          expect(scoreItem(item({ likelihood: worse, checked })).score).toBeGreaterThan(score);
        const less = checks[c + 1];
        if (less !== undefined)
          expect(scoreItem(item({ likelihood, checked: less })).score).toBeGreaterThan(score);
      });
    });
  });

  test('bands', () => {
    expect([0.5, 0.49, 0.25, 0.24].map(band)).toEqual(['🔴 高', '🟡 中', '🟡 中', '🟢 低']);
  });
});

test('changed files that no item names become an item of their own', () => {
  const items = [item()];
  expect(withLeftovers(items, ['src/server/coverage/report.ts'])).toEqual(items);
  const more = withLeftovers(items, [
    'src/server/coverage/report.ts',
    'a',
    'b',
    'c',
    'd',
    'e',
    'f',
  ]);
  expect(more).toHaveLength(2);
  expect(more[1]).toMatchObject({ files: ['a', 'b', 'c', 'd', 'e', 'f'], checked: 'read' });
  expect(more[1]?.look).toEndWith(' ほか');
  expect(withLeftovers(items, ['x'])[1]?.look).toBe('x');
});

test('the table: highest first, the whole pull request takes the highest', () => {
  const text = riskMarkdown([
    item({ title: 'Small | one' }),
    item({
      title: 'Release',
      files: ['scripts/release/release.ts'],
      checked: 'read',
      look: 'what ships',
    }),
  ]);
  expect(text).toStartWith('### 🎯 見る重さ: 🔴 高 0.60\n');
  expect(text.indexOf('Release')).toBeLessThan(text.indexOf('Small'));
  expect(text).toContain(String.raw`| 🟢 低 **0.21** | Small \| one | 0.7 `);
  expect(text).toContain('| what ships |');
  expect(riskMarkdown([])).toContain('項目がありません');
});

describe('rules that hold the chosen levels up', () => {
  const file = 'src/server/coverage/report.ts';

  test('a large change cannot be called unlikely to break: 200 lines and 400 lines raise the level', () => {
    const small = scoreItem(item({ likelihood: 'trivial' }), new Map([[file, 199]]));
    expect([small.used, small.raised, small.lines]).toEqual(['trivial', [], 199]);
    const middle = scoreItem(item({ likelihood: 'trivial' }), new Map([[file, 200]]));
    expect(middle.used).toBe('local');
    expect(middle.raised).toEqual(['200 行以上なので、起きやすさを上げた']);
    const large = scoreItem(item({ likelihood: 'local' }), new Map([[file, 400]]));
    expect(large.used).toBe('wide');
    // (0.8 + 0.1) / 2 × 0.7
    expect(large.score).toBe(0.32);
    // a level already as high is left alone
    expect(scoreItem(item({ likelihood: 'wide' }), new Map([[file, 5000]])).raised).toEqual([]);
  });

  test('lines of tests and of the lock file are not counted', () => {
    const sizes = new Map([
      ['tests/repo/a.test.ts', 900],
      ['bun.lock', 5000],
      [file, 10],
    ]);
    const scored = scoreItem(item({ files: [file, 'tests/repo/a.test.ts', 'bun.lock'] }), sizes);
    expect(scored.lines).toBe(10);
    expect(scored.raised).toEqual([]);
  });

  test('a change where the reach is 1.0 never falls below the middle band', () => {
    const scored = scoreItem(
      item({ files: ['scripts/release/release.ts'], likelihood: 'trivial', checked: 'both' }),
    );
    // 1.0 × (0.2 + 0.1) / 2 = 0.15 without the rule
    expect(scored.score).toBe(0.25);
    expect(scored.band).toBe('🟡 中');
    expect(scored.raised).toEqual(['影響が 1.0 の所なので、「中」より下げない']);
    // the rules only ever raise
    expect(scoreItem(item({ files: ['scripts/release/release.ts'], checked: 'none' })).score).toBe(
      0.75,
    );
  });

  test('the table says why a score was raised, how deep to look, and when to split', () => {
    const text = riskMarkdown(
      [
        item({ likelihood: 'trivial' }),
        item({ title: 'Other', files: ['src/server/visual/visual.ts'] }),
      ],
      new Map([
        [file, 250],
        ['src/server/visual/visual.ts', 150],
      ]),
    );
    expect(text).toContain('| A change<br>⬆️ 200 行以上なので、起きやすさを上げた |');
    expect(text).toContain('| 250 |');
    expect(text).toContain('読む行が 400 行あります');
    expect(text).toContain('🔴 高 = 差分を全部読み、手でも動かす');
    // one item cannot be split by item
    expect(riskMarkdown([item()], new Map([[file, 900]]))).not.toContain('分けられないか');
  });

  test('line counts come from git: added plus deleted, nothing for binaries', () => {
    expect(
      parseNumstat('12\t3\tsrc/a.ts\n-\t-\tdocs/a.png\n0\t7\tname with\ttab.ts\n\nbroken\n'),
    ).toEqual(
      new Map([
        ['src/a.ts', 15],
        ['docs/a.png', 0],
        ['name with\ttab.ts', 7],
      ]),
    );
  });
});

test('the items file is checked before it is scored', () => {
  expect(parseItems([item()])).toEqual([item()]);
  expect(() => parseItems({})).toThrow('配列');
  expect(() => parseItems([item(), { ...item(), checked: 'sure' }])).toThrow('2 番目');
  expect(() => parseItems([{ ...item(), files: [1] }])).toThrow('1 番目');
});

test('the command', async () => {
  const log = spyOn(console, 'log').mockImplementation(() => undefined);
  const error = spyOn(console, 'error').mockImplementation(() => undefined);
  try {
    expect(await main([])).toBe(2);
    const bad = join(work, 'bad.json');
    await Bun.write(bad, '{}');
    expect(await main([bad])).toBe(2);
    const good = join(work, 'good.json');
    await Bun.write(good, JSON.stringify([item()]));
    expect(await main([good, 'no-such-ref-anywhere'])).toBe(2);
    expect(error).toHaveBeenCalledTimes(3);
    // against itself there is no change, so only the items of the file are listed
    expect(await main([good, 'HEAD'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toStartWith('### 🎯 見る重さ: 🟢 低 0.21');
    // for the review page: the same rows as data
    expect(await main([good, '--json', 'HEAD'])).toBe(0);
    expect(JSON.parse(String(log.mock.calls[1]?.[0]))).toEqual([
      {
        title: 'A change',
        score: 0.21,
        impact: [0.7, '使う人のだれもが通る所'],
        likelihood: [0.5, '1 つのモジュールの中のロジック'],
        checked: [0.1, '変更前と変更後を動かして比べた。試験もある'],
        lines: 0,
        raised: [],
        look: '',
      },
    ]);
  } finally {
    log.mockRestore();
    error.mockRestore();
  }
});
