/** ドキュメントのサイトの明るい背景は、カタログの画面と同じ灰色（site/.vitepress/theme/style.css）。 */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

import { resolveToken, tokensOf } from '../ui/readTokens';

const css = await Bun.file(join(import.meta.dir, '../../site/.vitepress/theme/style.css')).text();
const light = /^html:not\(\.dark\) \{\n(?<body>[^}]+)\}/mu.exec(css)?.groups?.['body'] ?? '';
const siteColor = (name: string): string | undefined =>
  new RegExp(`${name}: (#\\w+);`, 'u').exec(light)?.[1];

test.each([
  ['--vp-c-bg', '--soroe-bar-bg'],
  ['--vp-c-bg-alt', '--soroe-bg'],
  ['--vp-c-divider', '--soroe-border'],
  ['--vp-c-text-1', '--soroe-text'],
  ['--vp-c-text-2', '--soroe-text-muted'],
])('%s は、カタログの %s と同じ', (site, catalog) => {
  expect(siteColor(site)).toBe(resolveToken(tokensOf('light'), catalog));
});
