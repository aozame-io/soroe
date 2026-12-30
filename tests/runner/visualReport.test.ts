/** The HTML report, report.json and the job summary of the visual tests. */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { isVisualFailure, type VisualResult } from '../../src/server/visual/visual';
import { countByStatus, summaryMarkdown, writeReport } from '../../src/server/visual/visualReport';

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

  test('a small change is enlarged, and two images get a slider', async () => {
    const changed = (area: VisualResult['area'], actual?: string): VisualResult => ({
      ...result('changed', 'B'),
      area,
      images: { baseline: 'images/a "b".png', ...(actual === undefined ? {} : { actual }) },
    });
    const html = async (r: VisualResult): Promise<string> =>
      Bun.file(await writeReport(join(work, 'zoom'), [r])).text();
    // 20×10 at (100, 50) with 8 px around it: 36×26 from (92, 42), and 320 / 36 is 8 times
    const small = await html(changed({ x: 100, y: 50, width: 20, height: 10 }, 'images/c.png'));
    expect(small).toContain('aria-label="actual, changed area ×8"');
    expect(small).toContain('width:36px;height:26px;zoom:8;');
    expect(small).toContain('url(&quot;images/a &quot;b&quot;.png&quot;) -92px -42px');
    expect(small).toContain('<input type="range"');
    // at the corner the margin does not leave the image
    const corner = await html(changed({ x: 2, y: 0, width: 30, height: 30 }, 'images/c.png'));
    expect(corner).toContain('width:40px;height:38px;zoom:8;');
    expect(corner).toContain('-0px -0px');
    // 200 px across cannot be doubled in 320: the three images are enough
    const large = await html(changed({ x: 0, y: 0, width: 200, height: 40 }, 'images/c.png'));
    expect(large).not.toContain('class="crop"');
    expect(large).toContain('<input type="range"');
    // without the new screenshot (a size error) there is nothing to compare
    const alone = await html(changed({ x: 0, y: 0, width: 4, height: 4 }));
    expect(alone).not.toContain('class="crop"');
    expect(alone).not.toContain('<input type="range"');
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
