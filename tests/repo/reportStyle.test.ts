import { describe, expect, test } from 'bun:test';

import { REPORT_BASE_CSS, REPORT_STATUS_COLORS } from '../../src/request/reportStyle';
import { resolveToken, tokensOf } from '../ui/readTokens';

describe('the look of the pages written to disk', () => {
  test('the status colors are the ones of the screens, in light and in dark', () => {
    Object.entries(REPORT_STATUS_COLORS).forEach(([name, [inLight, inDark]]) => {
      expect([name, resolveToken(tokensOf('light'), name)]).toEqual([name, inLight]);
      expect([name, resolveToken(tokensOf('dark'), name)]).toEqual([name, inDark]);
    });
  });

  test('a page needs nothing from the network, and follows the system in dark', () => {
    expect(REPORT_BASE_CSS).not.toMatch(/url\(|@import|https?:/u);
    const dark = REPORT_BASE_CSS.slice(REPORT_BASE_CSS.indexOf('prefers-color-scheme:dark'));
    expect(REPORT_BASE_CSS).toContain('--soroe-bg:#f6f7f9');
    expect(dark).toContain('--soroe-bg:#15171b');
    expect(dark).toContain('--soroe-danger:#ff93a9');
    expect(REPORT_BASE_CSS).not.toContain(':;');
  });
});
