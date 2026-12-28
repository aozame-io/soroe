/**
 * 開いているページを撮って MP4 にする（videos.ts と scripts/demo.ts）。
 *
 * Chrome が画面の変わるたびに送ってくるこま（screencast）をためて、ffmpeg でどのブラウザーでも再生できる MP4（H.264）に
 * する。Playwright の録画（recordVideo）は WebM だけで、読み込み中から撮れてしまう。
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import type { Page } from '@playwright/test';

/** 最後のこまを見せておく長さ（秒）。止まっている間は、こまが来ない */
const HOLD = 1.2;
/** 1 こまを見せる長さの上限（秒）。撮っている途中で Mac がスリープしても、長い静止にしない */
const LONGEST = 10;

/** PATH の ffmpeg。無ければ、読み上げの試験（@guidepup）と一緒に node_modules に入るもの */
export async function ffmpeg(): Promise<string> {
  const bundled = resolve(import.meta.dir, '../../node_modules/ffmpeg-static/ffmpeg');
  const found = Bun.which('ffmpeg') ?? ((await Bun.file(bundled).exists()) ? bundled : undefined);
  if (found === undefined) throw new Error('ffmpeg が無い（macOS なら brew install ffmpeg）');
  return found;
}

type Film = {
  /** 撮るのをやめて、`file` に MP4 を書く */
  save: (file: string) => Promise<void>;
};

export async function startFilm(page: Page): Promise<Film> {
  const program = await ffmpeg();
  /** こまの JPEG と、撮られた時刻（秒） */
  const frames: { data: string; at: number }[] = [];
  const session = await page.context().newCDPSession(page);
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ data, at: metadata.timestamp ?? 0 });
    void session.send('Page.screencastFrameAck', { sessionId });
  });
  await session.send('Page.startScreencast', { format: 'jpeg', quality: 92 });
  return {
    async save(file) {
      await session.send('Page.stopScreencast');
      const work = await mkdtemp(join(tmpdir(), 'soroe-video-'));
      try {
        await Promise.all(
          frames.map(async ({ data }, index) => {
            await Bun.write(join(work, `${String(index)}.jpg`), Buffer.from(data, 'base64'));
          }),
        );
        // こまは画面が変わったときだけ来るので、次のこままでの長さを付けて並べる
        const list = frames.flatMap(({ at }, index) => {
          const next = frames[index + 1]?.at ?? at + HOLD;
          return [
            `file '${String(index)}.jpg'`,
            `duration ${Math.min(next - at, LONGEST).toFixed(4)}`,
          ];
        });
        // concat は、最後のこまの長さを読まない。同じこまをもう 1 度置く
        list.push(`file '${String(frames.length - 1)}.jpg'`);
        await Bun.write(join(work, 'frames.txt'), list.join('\n'));
        await Bun.$`${program} -y -loglevel error -f concat -safe 0 -i ${join(work, 'frames.txt')} -an -vf fps=25 -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart ${file}`;
      } finally {
        await rm(work, { recursive: true, force: true });
      }
    },
  };
}
