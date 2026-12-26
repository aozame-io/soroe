import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { REPORT_BASE_CSS, REPORT_STATUS_COLORS } from '../../src/request/reportStyle';

const tokens = join(import.meta.dir, '../../packages/ui/src/tokens');

/** `--name: value` pairs of the rule that starts with `selector`. */
function declarations(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf('}', start));
  return new Map(
    [...block.matchAll(/(--[\w-]+):\s*([^;]+);/gu)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]),
  );
}

describe('the look of the pages written to disk', () => {
  test('the status colors are the ones of the screens, in light and in dark', async () => {
    const base = declarations(await Bun.file(join(tokens, 'base.css')).text(), ':root');
    const purpose = await Bun.file(join(tokens, 'purpose.css')).text();
    const resolved = (rule: Map<string, string>, name: string): string | undefined =>
      base.get(/var\((--[\w-]+)\)/u.exec(rule.get(name) ?? '')?.[1] ?? '');
    const light = declarations(purpose, '[data-soroe-theme="system"]');
    const dark = declarations(purpose, '[data-soroe-theme="dark"]');
    Object.entries(REPORT_STATUS_COLORS).forEach(([name, [inLight, inDark]]) => {
      expect([name, resolved(light, name)]).toEqual([name, inLight]);
      expect([name, resolved(dark, name)]).toEqual([name, inDark]);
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
