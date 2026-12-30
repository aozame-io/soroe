/**
 * `soroe test` runs a story in each of its modes, against a real headless Chrome: the play function
 * and the accessibility check see the mode's globals, viewport and color scheme.
 */
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTests, type TestOptions } from '../../src/server/runner/runner';
import { warmChrome } from '../support/chrome';

warmChrome();

let dir: string;
const out: string[] = [];

// Faint text only where the color scheme is dark, and a play function that looks at the mode
const stories = `
const text = '<style>body { background: #fff } p { color: #111 } @media (prefers-color-scheme: dark) { p { color: #ddd } }</style><p>Some text</p>';
const seen = { theme: '', width: 0, dark: false };
export default { title: 'Modes', parameters: { a11y: { test: 'error' } } };
export const Without = { render: () => text };
export const Dark = {
  render: () => text,
  parameters: { visual: { modes: { light: { prefersColorScheme: 'light' }, dark: { prefersColorScheme: 'dark' } } } },
};
export const Inherited = {
  render: () => text,
  parameters: { visual: { modes: { dark: { prefersColorScheme: 'dark', disable: true } } } },
};
// The screenshot is off, the test in the mode is not
export const NotCaptured = { ...Dark, tags: ['!visual'] };
export const Play = {
  render: (_args, { globals }) => '<p>' + String(globals.theme) + ' ' + innerWidth + ' ' + matchMedia('(prefers-color-scheme: dark)').matches + '</p>',
  parameters: { visual: { modes: {
    plain: {},
    phone: { theme: 'sunset', viewport: '320x480' },
    night: { prefersColorScheme: 'dark' },
  } } },
  play: ({ canvasElement }) => {
    const text = canvasElement.textContent;
    if (text !== 'undefined 1024 false') throw new Error('saw ' + text);
  },
};
// A first mode that differs from the plain run in one thing only: each of them has to be run
export const OnlyDark = { render: () => text, parameters: { visual: { modes: { dark: { prefersColorScheme: 'dark' } } } } };
const never = (what) => ({
  render: (_args, { globals }) => '<p>' + String(globals.theme) + ' ' + innerWidth + '</p>',
  play: ({ canvasElement }) => {
    if (canvasElement.textContent.includes(what)) throw new Error('saw ' + canvasElement.textContent);
  },
});
export const OnlyTheme = { ...never('sunset'), parameters: { visual: { modes: { themed: { theme: 'sunset' } } } } };
export const OnlyPhone = { ...never('320'), parameters: { visual: { modes: { phone: { viewport: '320x480' } } } } };
export const After = {
  render: () => '<p>' + innerWidth + ' ' + matchMedia('(prefers-color-scheme: dark)').matches + '</p>',
  play: (({ canvasElement }) => {
    if (canvasElement.textContent !== '1024 false') throw new Error('left over: ' + canvasElement.textContent);
  }),
};
`;

const run = (extra: Partial<TestOptions> = {}) =>
  runTests({
    cwd: dir,
    renderer: 'vanilla',
    addons: ['@soroe/addon-a11y'],
    maxWorkers: 1,
    timeout: 8000,
    ...extra,
  });

type Summary = Awaited<ReturnType<typeof run>>;
const errorOf = (summary: Summary, id: string): string | undefined => {
  const result = summary.results.find((r) => r.id === `modes--${id}`);
  expect(result).toBeDefined();
  return result?.error;
};

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-modes-'));
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await symlink(
    join(import.meta.dir, '../../packages/addon-a11y'),
    join(dir, 'node_modules/@soroe/addon-a11y'),
  );
  await Bun.write(join(dir, 'src/Modes.stories.js'), stories);
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation((...a: unknown[]) => {
      out.push(a.map(String).join(' '));
    });
  });
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

test('a story fails for what is wrong in one of its modes only', async () => {
  const summary = await run();
  expect(errorOf(summary, 'without')).toBeUndefined();
  expect(errorOf(summary, 'inherited')).toBeUndefined();
  expect(errorOf(summary, 'dark')).toMatch(/^dark: .*a11y serious: .*\(color-contrast\)$/u);
  expect(errorOf(summary, 'not-captured')).toContain('dark: ');
  const play = errorOf(summary, 'play')?.split('\n') ?? [];
  expect(play).toHaveLength(2);
  expect(play[0]).toContain('phone: ');
  expect(play[0]).toContain('saw sunset 320 false');
  expect(play[1]).toContain('night: ');
  expect(play[1]).toContain('saw undefined 1024 true');
  expect(errorOf(summary, 'only-dark')).toMatch(/^dark: .*\(color-contrast\)$/u);
  expect(errorOf(summary, 'only-theme')).toMatch(/^themed: .*saw sunset 1024$/u);
  expect(errorOf(summary, 'only-phone')).toMatch(/^phone: .*saw undefined 320$/u);
  // The next story on the page starts without any of it
  expect(errorOf(summary, 'after')).toBeUndefined();
  expect(summary).toMatchObject({ passed: 3, failed: 6 });
});

test('with --visual the same modes fail, the ones without a screenshot too', async () => {
  const screenshots = {
    dir: join(dir, 'shots'),
    reportDir: join(dir, 'report'),
    missing: 'write' as const,
  };
  const summary = await run({ screenshots });
  expect(summary).toMatchObject({ passed: 3, failed: 6 });
  expect(errorOf(summary, 'not-captured')).toContain('dark: ');
  const shots = summary.visual?.results.filter((r) => r.id === 'modes--dark');
  expect(shots?.map((r) => [r.mode, r.status])).toEqual([
    ['light', 'new'],
    ['dark', 'error'],
  ]);
  expect(shots?.[1]?.message).toContain('color-contrast');
});

test('without the accessibility checks only the play function counts', async () => {
  const summary = await run({ a11y: false });
  expect(errorOf(summary, 'dark')).toBeUndefined();
  expect(errorOf(summary, 'only-dark')).toBeUndefined();
  expect(summary).toMatchObject({ passed: 6, failed: 3 });
});
