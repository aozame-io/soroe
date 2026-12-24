/**
 * E2E の録画を、続けて再生できる 1 枚のページにまとめる reporter（`mise run test:e2e:record`）。
 *
 * Playwright の録画は、試験が開いたページごとに別のファイルになる。そのままでは通しで見られないので、
 * `e2e-recording/` に集め、ファイルの順・書いてある順に並べて、終わったら次へ進むページを書く。
 */
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

import { type Clip, recordingPage } from './recordingPage';

const OUT = path.resolve(import.meta.dirname, '../e2e-recording');

type Recorded = { file: string; line: number; clip: Omit<Clip, 'src'>; from: string };

export default class RecordingReporter implements Reporter {
  private readonly recorded: Recorded[] = [];

  onTestEnd(test: TestCase, result: TestResult): void {
    const file = path.basename(test.location.file, '.spec.ts');
    const mode = test.parent.project()?.name ?? '';
    const videos = result.attachments.flatMap((a) =>
      a.name === 'video' && a.path !== undefined ? [a.path] : [],
    );
    for (const [i, from] of videos.entries()) {
      const nth = videos.length > 1 ? `（画面 ${String(i + 1)}）` : '';
      this.recorded.push({
        file,
        line: test.location.line,
        clip: {
          group: `${file}（${mode}）`,
          title: `${test.title}${nth}`,
          failed: !test.ok(),
        },
        from,
      });
    }
  }

  async onEnd(): Promise<void> {
    await rm(OUT, { recursive: true, force: true });
    await mkdir(OUT, { recursive: true });
    const sorted = this.recorded.toSorted(
      (a, b) =>
        a.clip.group.localeCompare(b.clip.group) || a.line - b.line || a.from.localeCompare(b.from),
    );
    const clips = await Promise.all(
      sorted.map(async ({ clip: { group, title, failed }, from }, i): Promise<Clip> => {
        const src = `${String(i + 1).padStart(4, '0')}.webm`;
        await copyFile(from, path.join(OUT, src));
        return { group, title, failed, src };
      }),
    );
    const page = path.join(OUT, 'index.html');
    await writeFile(page, recordingPage(clips));
    // Playwright は、録画に要る ffmpeg が古いと、何も言わずに録画だけを落とす
    if (clips.length === 0) {
      process.stdout.write(
        '\n録画が 1 本もありません。`mise run test:e2e:install` を試してください\n',
      );
      return;
    }
    process.stdout.write(`\n録画 ${String(clips.length)} 本: ${page}\n`);
  }
}
