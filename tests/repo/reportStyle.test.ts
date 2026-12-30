import { describe, expect, test } from 'bun:test';

import {
  REPORT_BASE_CSS,
  REPORT_SIZES,
  REPORT_STATUS_COLORS,
  reportBadge,
  reportDisclosure,
  reportPartsCss,
  reportTable,
} from '../../src/server/request/reportStyle';
import { resolveToken, tokensOf } from '../ui/readTokens';

describe('the look of the pages written to disk', () => {
  test('the status colors are the ones of the screens, in light and in dark', () => {
    Object.entries(REPORT_STATUS_COLORS).forEach(([name, [inLight, inDark]]) => {
      expect([name, resolveToken(tokensOf('light'), name)]).toEqual([name, inLight]);
      expect([name, resolveToken(tokensOf('dark'), name)]).toEqual([name, inDark]);
    });
  });

  test('the parts are Najimu’s, with every size they read', async () => {
    Object.entries(REPORT_SIZES).forEach(([name, value]) => {
      expect([name, resolveToken(tokensOf('light'), name)]).toEqual([name, value]);
    });
    const css = await reportPartsCss('badge', 'table', 'text');
    const read = [...css.matchAll(/var\((--soroe-[\w-]+)/gu)].map((m) => m[1] ?? '');
    expect(read.length).toBeGreaterThan(0);
    expect(read.filter((name) => !REPORT_BASE_CSS.includes(`${name}:`))).toEqual([]);
    const html = [
      reportBadge('danger', 'changed'),
      reportTable('Props', ''),
      reportDisclosure('More', ''),
    ].join('');
    const classes = [...html.matchAll(/class="(?<names>[^"]+)"/gu)].flatMap(
      (m) => m.groups?.['names']?.split(' ') ?? [],
    );
    expect(classes).toHaveLength(5);
    expect(classes.filter((name) => !css.includes(`.${name}`))).toEqual([]);
  });

  test('the name of a table is text, not HTML', () => {
    expect(reportTable('Props of <b>', '')).toContain('aria-label="Props of &lt;b&gt;"');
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
