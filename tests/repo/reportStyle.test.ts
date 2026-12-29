import { describe, expect, test } from 'bun:test';

import {
  REPORT_BASE_CSS,
  REPORT_SIZES,
  REPORT_STATUS_COLORS,
  reportBadge,
  reportBadgeCss,
} from '../../src/request/reportStyle';
import { resolveToken, tokensOf } from '../ui/readTokens';

describe('the look of the pages written to disk', () => {
  test('the status colors are the ones of the screens, in light and in dark', () => {
    Object.entries(REPORT_STATUS_COLORS).forEach(([name, [inLight, inDark]]) => {
      expect([name, resolveToken(tokensOf('light'), name)]).toEqual([name, inLight]);
      expect([name, resolveToken(tokensOf('dark'), name)]).toEqual([name, inDark]);
    });
  });

  test('the badge is Najimu’s, with every size it reads', async () => {
    Object.entries(REPORT_SIZES).forEach(([name, value]) => {
      expect([name, resolveToken(tokensOf('light'), name)]).toEqual([name, value]);
    });
    const css = await reportBadgeCss();
    const read = [...css.matchAll(/var\((--soroe-[\w-]+)/gu)].map((m) => m[1] ?? '');
    expect(read.length).toBeGreaterThan(0);
    expect(read.filter((name) => !REPORT_BASE_CSS.includes(`${name}:`))).toEqual([]);
    const classes = [...reportBadge('danger', 'changed').matchAll(/soroe-[\w-]+/gu)].map(
      (m) => m[0],
    );
    expect(classes).toHaveLength(2);
    expect(classes.filter((name) => !css.includes(`.${name}`))).toEqual([]);
  });

  test('a page needs nothing from the network, and follows the system in dark', () => {
    expect(REPORT_BASE_CSS).not.toMatch(/url\(|@import|https?:/u);
    const dark = REPORT_BASE_CSS.slice(REPORT_BASE_CSS.indexOf('prefers-color-scheme:dark'));
    expect(REPORT_BASE_CSS).toContain('--soroe-bg:#e2e7ee');
    expect(dark).toContain('--soroe-bg:#15171b');
    expect(dark).toContain('--soroe-danger:#ff93a9');
    expect(REPORT_BASE_CSS).not.toContain(':;');
  });
});
