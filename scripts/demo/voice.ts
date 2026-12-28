/**
 * デモの字幕を読み上げる声（日本語だけ）。chibi-tts（Apache-2.0）で、この PC の中で音を作る。字幕は外に送らない。
 *
 * 声と読み方のモデル（約 10 MB）は、初めて使うときに Hugging Face から取り、node_modules/.cache に置く。版と
 * SHA-256 は chibi-runtime の一覧で決まっていて、読み込むたびに確かめられる。
 */
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { fetchModel, resolve as findModel } from 'chibi-runtime';
import { load } from 'chibi-runtime/tts';

import type { Sound } from '../screenshots/sound';

const VOICES = ['mio', 'yamato'] as const;
type Voice = (typeof VOICES)[number];

export const isVoice = (value: string): value is Voice => VOICES.some((voice) => voice === value);

const CACHE = resolve(import.meta.dir, '../../node_modules/.cache/soroe-demo-voice');
const MODELS = ['chibi-tts', 'chibi-yomi', 'chibi-yomi:words'];

/** そのままだと読み間違える言葉。`'` は声が下がる所 */
const READINGS = [
  // 「Soroe とは」を「ソロオトワ」と読む。「ソ」だけを高く読む
  ['Soroe', "ソ'ロエ"],
  ['1手', "ヒト'テ"],
  ['1つ', "ヒト'ツ"],
  // 「開いて」を「アライテ」と読む
  ['開い', 'ヒライ'],
  // 「描いて」を「エカイテ」と読む
  ['描い', 'カイ'],
] as const;

/** 数字の前後の空きを詰める。空いていると「1 つ」を「イチ ツ」と読む */
const forReading = (text: string): string => text.replaceAll(/(?<=\d) | (?=\d)/gu, '');

/** まだ手元に無いモデルを取ってくる */
async function keepModels(): Promise<void> {
  await Promise.all(
    MODELS.map(async (name) => {
      const { entry, file } = findModel(name);
      const kept = Bun.file(join(CACHE, entry.name, file.file));
      if (kept.size === file.size) return;
      await Bun.write(kept, await fetchModel(name));
    }),
  );
}

/** 読み上げた音と、台本の `|` を読む時刻（音の頭からの秒） */
export type Speech = { sound: Sound; cues: number[] };

type Timing = { sentence: string; symbols: string[]; frames: number[] };

/** 声を用意する。返す関数に文を渡すと、読み上げた音になる。文の中の `|` は読まずに、そこを読む時刻を返す */
export async function loadVoice(voice: Voice): Promise<(text: string) => Speech> {
  try {
    await keepModels();
  } catch (error) {
    throw new Error('声のモデルを取れない。声なしで見るなら --voice none', { cause: error });
  }
  const speaker = await load('chibi-tts', { base: pathToFileURL(CACHE) });
  /** 文の頭を読むのに要る音の数。後ろの 2 つは、文の終わりの印 */
  const soundsIn = (start: string): number => {
    const read: unknown = JSON.parse(
      speaker.reader.read_layer1_with_words(start.normalize('NFKC'), READINGS),
    );
    const symbols: unknown = read instanceof Object ? Reflect.get(read, 'symbols') : undefined;
    return Array.isArray(symbols) ? Math.max(0, symbols.length - 2) : 0;
  };
  return (text) => {
    const parts = forReading(text).split('|');
    const words = parts.join('');
    const timings: Timing[] = [];
    const { audio, sampleRate } = speaker.speak(words, {
      voice,
      words: READINGS,
      durations(timing) {
        timings.push(timing);
        return timing.frames;
      },
    });
    const cues = parts.slice(0, -1).map((_, index) => {
      const before = parts.slice(0, index + 1).join('').length;
      let from = 0;
      let frames = 0;
      // 印のある文までは文の長さを足し、その文の中は、印までの音の長さを足す
      timings.some((timing) => {
        const inside = before <= from + timing.sentence.length;
        const count = inside ? soundsIn(words.slice(from, before)) : timing.frames.length;
        frames += timing.frames.slice(0, count).reduce((sum, frame) => sum + frame, 0);
        from += timing.sentence.length;
        return inside;
      });
      return (frames * speaker.frameMs) / 1000;
    });
    return { sound: { samples: audio, rate: sampleRate }, cues };
  };
}
