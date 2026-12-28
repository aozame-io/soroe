/** デモの読み上げを、動画の正しい所に入れる（scripts/screenshots/sound.ts）。 */
import { expect, test } from 'bun:test';

import { filmTime, mix, secondsOf, toWav } from '../../scripts/screenshots/sound';

test('音は、動画の上での時刻に入る', () => {
  const frames = [{ at: 100 }, { at: 102 }, { at: 103 }];
  expect(filmTime(frames, 100)).toBe(0);
  expect(filmTime(frames, 102.5)).toBe(2.5);
  // 最後のこまが出たあとも、こまは来なくても時間は進む
  expect(filmTime(frames, 105)).toBe(5);
});

test('長い静止は動画で縮むので、あとの音も同じだけ前に寄る', () => {
  // 100 → 160 の静止は、動画では 10 秒になる
  expect(filmTime([{ at: 100 }, { at: 160 }], 161)).toBe(11);
});

test('音を時刻どおりに並べ、間は無音にする', () => {
  const sound = { samples: Float32Array.of(0.5, -0.5), rate: 10 };
  const track = mix([
    { sound, at: 0.1 },
    { sound, at: 0.5 },
  ]);
  expect([...track.samples]).toEqual([0, 0.5, -0.5, 0, 0, 0.5, -0.5]);
  expect(secondsOf(track)).toBe(0.7);
});

test('高さの違う音は混ぜない', () => {
  const samples = Float32Array.of(0);
  expect(() =>
    mix([
      { sound: { samples, rate: 10 }, at: 0 },
      { sound: { samples, rate: 20 }, at: 1 },
    ]),
  ).toThrow('そろっていない');
});

test('WAV に書いた長さと波形が合う', () => {
  const wav = toWav({ samples: Float32Array.of(1, -1, 2), rate: 24_000 });
  const view = new DataView(wav.buffer);
  expect(new TextDecoder().decode(wav.subarray(0, 4))).toBe('RIFF');
  expect(view.getUint32(24, true)).toBe(24_000);
  expect(view.getUint32(40, true)).toBe(6);
  // 範囲を超えた値は、裏返らずに上限で止まる
  expect([44, 46, 48].map((at) => view.getInt16(at, true))).toEqual([32_767, -32_767, 32_767]);
});
