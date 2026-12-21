/** The HTML report, report.json and the job summary of the visual tests. */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { isVisualFailure, type VisualResult } from '../src/visual';
import { countByStatus, summaryMarkdown, writeReport } from '../src/visualReport';

const work = await mkdtemp(join(tmpdir(), 'soroe-visual-report-'));
afterAll(() => rm(work, { recursive: true, force: true }));

describe('report', () => {
  const result = (status: VisualResult['status'], label: string): VisualResult => ({
    id: 'x',
    label,
    viewport: { width: 1024, height: 768 },
    file: 'x.png',
    status,
    message: status === 'changed' ? '3 px differ | <b>' : undefined,
    images: status === 'changed' ? { baseline: 'images/x.baseline.png' } : {},
  });
  const results = [
    result('passed', 'A › Ok'),
    result('changed', 'B › <Changed>'),
    result('new', 'C › New'),
  ];

  test('counts and failure status', () => {
    expect(countByStatus(results)).toMatchObject({ passed: 1, changed: 1, new: 1, missing: 0 });
    expect(results.map((r) => isVisualFailure(r))).toEqual([false, true, false]);
  });

  test('HTML lists what needs a look, escaped, failures first', async () => {
    const dir = join(work, 'report');
    const path = await writeReport(dir, results);
    const html = await Bun.file(path).text();
    expect(html).toContain('B › &lt;Changed&gt;');
    expect(html).toContain('3 px differ | &lt;b&gt;');
    expect(html).toContain('src="images/x.baseline.png"');
    expect(html).not.toContain('A › Ok');
    expect(html.indexOf('Changed')).toBeLessThan(html.indexOf('C › New'));
    const json: unknown = await Bun.file(join(dir, 'report.json')).json();
    expect(json).toMatchObject({ counts: { changed: 1 } });
    const emptyReport = await writeReport(join(work, 'empty'), []);
    expect(await Bun.file(emptyReport).text()).toContain('No visual changes.');
  });

  test('job summary in Markdown', () => {
    const md = summaryMarkdown(results, 'Visual (react)');
    expect(md).toContain('### Visual (react)');
    expect(md).toContain('passed 1 · new 1 · changed 1');
    expect(md).toContain(
      String.raw`| changed | B › &lt;Changed> | x.png | 3 px differ \| &lt;b> |`,
    );
    expect(md).not.toContain('A › Ok');
    expect(summaryMarkdown([])).toContain('No stories.');
    expect(summaryMarkdown([result('passed', 'A')])).toContain('No visual changes.');
  });
});
