/** The counting rules of the development report (scripts/devReport, scripts/devReport/README.md). */
import { describe, expect, test } from 'bun:test';

import {
  categoryNames,
  categoryOf,
  counted,
  itemsOf,
  kindOf,
  median,
  percent,
  quantile,
  viewpointOf,
  weightOf,
} from '../../scripts/devReport/rules';
import { floor, minutes, pickBucket, short, stamp } from '../../scripts/devReport/time';

describe('rules', () => {
  test('a pull request is large when either lines or files are many, small only when both are few', () => {
    expect(weightOf(1, 1000)).toBe('大');
    expect(weightOf(30, 10)).toBe('大');
    expect(weightOf(5, 199)).toBe('小');
    expect(weightOf(6, 199)).toBe('中');
    expect(weightOf(5, 200)).toBe('中');
  });

  test('the viewpoint comes from a leading emoji or a conventional prefix, not from a plain word', () => {
    expect(viewpointOf('✨ 足す')).toBe('機能');
    expect(viewpointOf('feat(ui): add')).toBe('機能');
    expect(viewpointOf('fix!: crash')).toBe('不具合の直し');
    expect(viewpointOf('Feature flags cleanup')).toBe('その他');
    expect(viewpointOf('⬆️ Bump x')).toBe('依存関係');
    expect(kindOf('Something', ['bug'])).toBe('直し');
    expect(kindOf('📝 docs', ['bug'])).toBe('その他');
  });

  test('items are the outer bullets of the changes section, sub-headings included', () => {
    const body = '## 変更内容\n\n### 画面\n- a\n  - a1\n- b\n\n### 中身\n* c\n\n## 確認\n- x';
    expect(itemsOf(body)).toBe(3);
    expect(itemsOf('## Changes\n- a\n')).toBe(1);
    expect(itemsOf('本文だけ')).toBe(1);
  });

  test('files are sorted into kinds by the first pattern that matches', () => {
    expect(categoryOf('bun.lock')).toBe('生成物・取り込み');
    expect(categoryOf('src/vendor/x.js')).toBe('生成物・取り込み');
    expect(categoryOf('docs/ja/index.md')).toBe('訳');
    expect(categoryOf('src/a.test.ts')).toBe('テスト・計測');
    expect(categoryOf('src/a.ts')).toBe('製品コード');
    expect(categoryOf('README.md')).toBe('ドキュメント');
    expect(categoryOf('mise.toml')).toBe('その他');
    expect(counted('訳')).toBe(false);
    expect(counted('その他')).toBe(true);
    expect(categoryNames()).toEqual([
      '製品コード',
      'テスト・計測',
      'ドキュメント',
      '訳',
      'その他',
      '生成物・取り込み',
    ]);
  });

  test('quantiles interpolate, and nothing gives null', () => {
    expect(median([3, 1, 2, 10])).toBe(2.5);
    expect(quantile([1, 2, 3, 4, 5], 0.75)).toBe(4);
    expect(median([])).toBeNull();
    expect(percent(1, 3)).toBe(33.3);
    expect(percent(0, 0)).toBeNull();
  });
});

describe('time', () => {
  // In Japan this is 01:30 on Thursday the 24th.
  const at = Date.parse('2026-12-23T16:30:00Z');

  test('a time is written with its offset', () => {
    expect(stamp(at, 9)).toBe('2026-12-24T01:30:00+09:00');
    expect(stamp(at, -3.5)).toBe('2026-12-23T13:00:00-03:30');
  });

  test('buckets start at the local hour, midnight and Monday', () => {
    expect(stamp(floor(at, 'hour', 9), 9)).toBe('2026-12-24T01:00:00+09:00');
    expect(stamp(floor(at, 'day', 9), 9)).toBe('2026-12-24T00:00:00+09:00');
    expect(stamp(floor(at, 'week', 9), 9)).toBe('2026-12-21T00:00:00+09:00');
    expect(short(at, 'hour', 9)).toBe('12/24 01時');
    expect(short(at, 'day', 9)).toBe('12/24');
  });

  test('the bucket follows the length of the period', () => {
    expect(minutes(0, 90_000)).toBe(1.5);
    expect(pickBucket(Date.parse('2026-01-01'), Date.parse('2026-01-05'))).toBe('hour');
    expect(pickBucket(Date.parse('2026-01-01'), Date.parse('2026-03-01'))).toBe('day');
    expect(pickBucket(Date.parse('2025-01-01'), Date.parse('2026-03-01'))).toBe('week');
  });
});
