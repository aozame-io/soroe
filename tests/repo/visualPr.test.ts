/** The one-file visual report and the pull request comment that CI makes from visual-report/ (scripts/visualPr.ts). */
import { afterAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  commentBody,
  main,
  MARKER,
  needLook,
  readReports,
  writeSingleFile,
} from '../../scripts/visualPr';
import type { VisualResult } from '../../src/visual/visual';
import { writeReport } from '../../src/visual/visualReport';

const work = await mkdtemp(join(tmpdir(), 'soroe-visual-pr-test-'));
afterAll(() => rm(work, { recursive: true, force: true }));

const PNG = Uint8Array.fromBase64(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==',
);

const result = (status: VisualResult['status'], label: string): VisualResult => ({
  id: label,
  label,
  viewport: { width: 1024, height: 768 },
  file: `${label}.png`,
  status,
  message: status === 'changed' ? '3 px differ | <b> @someone' : undefined,
  area: status === 'changed' ? { x: 0, y: 0, width: 1, height: 1 } : undefined,
  images:
    status === 'changed'
      ? { baseline: 'images/b.png', actual: 'images/a.png', diff: 'images/d.png' }
      : status === 'new'
        ? { actual: 'images/a.png' }
        : {},
});

/** A report folder as `mise run test:visual:base` leaves it: one folder per example. */
async function reportDir(name: string, examples: Record<string, VisualResult[]>): Promise<string> {
  const dir = join(work, name);
  for (const [example, results] of Object.entries(examples)) {
    // oxlint-disable-next-line no-await-in-loop -- a handful of small folders
    await writeReport(join(dir, example), results);
    for (const file of ['a', 'b', 'd'])
      // oxlint-disable-next-line no-await-in-loop -- a handful of small files
      await Bun.write(join(dir, example, `images/${file}.png`), PNG);
  }
  return dir;
}

const dir = await reportDir('mixed', {
  react: [result('passed', 'Ok'), result('changed', 'Button › Primary')],
  hono: [result('new', 'Card › New')],
  vanilla: [result('passed', 'Quiet')],
});

test('reads every example and names it in the label', async () => {
  const reports = await readReports(dir);
  expect(reports.map((r) => r.example)).toEqual(['hono', 'react', 'vanilla']);
  expect(needLook(reports).map((r) => r.label)).toEqual([
    'hono › Card › New',
    'react › Button › Primary',
  ]);
});

test('the one file carries its images and reads nothing from outside', async () => {
  const out = join(work, 'single.html');
  await writeSingleFile(dir, out);
  const html = await Bun.file(out).text();
  expect(html).toContain('react › Button › Primary');
  expect(html).toContain('hono › Card › New');
  expect(html).toContain(`src="data:image/png;base64,${PNG.toBase64()}"`);
  // nothing that a browser would have to fetch, and no link to a data: URL (browsers do not follow those)
  expect(html).not.toMatch(/(?:src|href)="(?!data:)/u);
  expect(html).not.toContain('url(&quot;images/');
  expect(html).not.toContain('href="data:');
  expect(html).toContain('passed: 2');
});

test('past the budget, stories stay in the file without their images', async () => {
  const out = join(work, 'small.html');
  // room for the one image of the new story, not for the three of the changed one
  await writeSingleFile(dir, out, PNG.length * 3);
  const html = await Bun.file(out).text();
  expect(html.split('data:image/png').length - 1).toBe(1);
  expect(html).toContain('react › Button › Primary');
  expect(html).toContain('3 px differ | &lt;b&gt; @someone (images left out');
});

test('the comment: tally, link, rows that cannot break the table or mention anyone', async () => {
  const body = commentBody(
    await readReports(dir),
    'https://github.com/o/r/actions/runs/1/artifacts/2',
  );
  expect(body.startsWith(MARKER)).toBe(true);
  expect(body).toContain('変わった 1 · 新しい 1');
  expect(body).toContain('[レポートを開く](https://github.com/o/r/actions/runs/1/artifacts/2)');
  expect(body).toContain(
    `${String.raw`| 変わった | react › Button › Primary | 3 px differ \| &lt;b> @`}\u200Bsomeone |`,
  );
  expect(commentBody(await readReports(dir))).toContain('レポートは上げられませんでした');
});

test('the comment without changes, without reports, and with more rows than it lists', async () => {
  const quiet = await reportDir('quiet', { react: [result('passed', 'Ok')] });
  expect(commentBody(await readReports(quiet))).toContain('変わったストーリーはありません');
  expect(commentBody(await readReports(join(work, 'nothing-here')))).toContain(
    '撮る前に止まりました',
  );
  const many = await reportDir('many', {
    react: Array.from({ length: 33 }, (_, i) => result('new', `Story ${String(i)}`)),
  });
  const body = commentBody(await readReports(many), 'https://example.com/r');
  expect(body.split('\n').filter((line) => line.startsWith('| 新しい |'))).toHaveLength(30);
  expect(body).toContain('ほか 3 件。');
});

test('the command writes the comment for the next job, and the file', async () => {
  const output = join(work, 'output.txt');
  expect(await main(['comment', dir, 'https://example.com/r'], output)).toBe(0);
  expect(await Bun.file(output).text()).toMatch(
    /^fresh=true\nbody<<(?<end>END_[\w-]+)\n<!-- soroe-visual-report -->\n[\s\S]*\n\k<end>\n$/u,
  );
  const quietOutput = join(work, 'quiet-output.txt');
  expect(await main(['comment', join(work, 'quiet')], quietOutput)).toBe(0);
  expect(await Bun.file(quietOutput).text()).toStartWith('fresh=false\n');

  const out = join(work, 'by-command.html');
  expect(await main(['html', dir, out])).toBe(0);
  expect(await Bun.file(out).text()).toContain('react › Button › Primary');
});

test('the command says how it is used, and prints the comment outside CI', async () => {
  const error = spyOn(console, 'error').mockImplementation(() => undefined);
  const log = spyOn(console, 'log').mockImplementation(() => undefined);
  try {
    expect(await main([])).toBe(2);
    expect(await main(['html', dir])).toBe(2);
    expect(error).toHaveBeenCalledTimes(2);
    expect(await main(['comment', dir], '')).toBe(0);
    expect(log.mock.calls[0]?.[0]).toStartWith(MARKER);
  } finally {
    error.mockRestore();
    log.mockRestore();
  }
});
