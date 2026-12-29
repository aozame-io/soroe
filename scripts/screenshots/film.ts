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

import { filmTime, LONGEST, mix, toWav, type Sound } from './sound';

/** 最後のこまを、少なくともこれだけ見せる（秒） */
const HOLD = 1.2;

/** PATH の ffmpeg。無ければ、読み上げの試験（@guidepup）と一緒に node_modules に入るもの */
export async function ffmpeg(): Promise<string> {
  const bundled = resolve(import.meta.dir, '../../node_modules/ffmpeg-static/ffmpeg');
  const found = Bun.which('ffmpeg') ?? ((await Bun.file(bundled).exists()) ? bundled : undefined);
  if (found === undefined) throw new Error('ffmpeg が無い（macOS なら brew install ffmpeg）');
  return found;
}

type Frame = { data: string; at: number };

export type Film = {
  /** いまの所に音を入れる */
  play: (sound: Sound) => void;
  /** 撮るのをやめて、`file` に MP4 を書く。`small` は、ガイドに載せる長めの動画のために、画面と音を小さくする */
  save: (file: string, small?: boolean) => Promise<void>;
  /** 撮るのをやめる。途中でつまずいたときも、同じページで次を撮る前に呼ぶ */
  stop: () => Promise<void>;
};

export async function startFilm(page: Page): Promise<Film> {
  const program = await ffmpeg();
  /** こまの JPEG と、撮られた時刻（秒） */
  const frames: Frame[] = [];
  /** 入れる音と、鳴らし始めた時刻（秒） */
  const sounds: { sound: Sound; at: number }[] = [];
  const session = await page.context().newCDPSession(page);
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ data, at: metadata.timestamp ?? 0 });
    void session.send('Page.screencastFrameAck', { sessionId });
  });
  await session.send('Page.startScreencast', { format: 'jpeg', quality: 92 });
  return {
    play(sound) {
      sounds.push({ sound, at: Date.now() / 1000 });
    },
    async save(file, small = false) {
      // 止まっている間はこまが来ないので、最後のこまは、ここまで見せていたことにする
      const ended = Date.now() / 1000;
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
          const next = frames[index + 1]?.at ?? Math.max(at + HOLD, ended);
          return [
            `file '${String(index)}.jpg'`,
            `duration ${Math.min(next - at, LONGEST).toFixed(4)}`,
          ];
        });
        // concat は、最後のこまの長さを読まない。同じこまをもう 1 度置く
        list.push(`file '${String(frames.length - 1)}.jpg'`);
        await Bun.write(join(work, 'frames.txt'), list.join('\n'));
        const track = join(work, 'sound.wav');
        const placed = sounds.map(({ sound, at }) => ({ sound, at: filmTime(frames, at) }));
        if (placed.length > 0) await Bun.write(track, toWav(mix(placed)));
        const audio =
          placed.length > 0 ? ['-i', track, '-c:a', 'aac', '-b:a', small ? '64k' : '96k'] : ['-an'];
        await Bun.$`${program} -y -loglevel error -f concat -safe 0 -i ${join(work, 'frames.txt')} ${audio} -vf ${small ? 'fps=25,scale=1280:-2' : 'fps=25'} -c:v libx264 -preset slow -crf ${small ? 31 : 28} -pix_fmt yuv420p -movflags +faststart ${file}`;
      } finally {
        await rm(work, { recursive: true, force: true });
      }
    },
    async stop() {
      await session.detach();
    },
  };
}
