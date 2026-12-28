/** 音の波形を、動画の時刻に合わせて並べ、WAV にする（デモの読み上げ）。 */

/** 1 チャンネルの音。`samples` は -1〜1、`rate` は 1 秒あたりの数 */
export type Sound = { samples: Float32Array; rate: number };

export const secondsOf = ({ samples, rate }: Sound): number => samples.length / rate;

/** 1 こまを見せる長さの上限（秒）。撮っている途中で Mac がスリープしても、長い静止にしない */
export const LONGEST = 10;

/** 撮り始めから `at`（時刻）までの、動画の上での長さ（秒）。こまの長さに上限があるので、時計の差とは限らない */
export function filmTime(frames: readonly { at: number }[], at: number): number {
  return frames.reduce((total, frame, index) => {
    const end = Math.min(at, frames[index + 1]?.at ?? at);
    return total + Math.min(Math.max(0, end - frame.at), LONGEST);
  }, 0);
}

/** 音を、それぞれの始まる時刻（秒）に置いて 1 本にする。高さ（rate）は、どれも同じでないといけない */
export function mix(sounds: readonly { sound: Sound; at: number }[]): Sound {
  const rate = sounds[0]?.sound.rate ?? 24_000;
  if (sounds.some(({ sound }) => sound.rate !== rate)) throw new Error('音の高さがそろっていない');
  const placed = sounds.map(({ sound, at }) => ({
    samples: sound.samples,
    start: Math.max(0, Math.round(at * rate)),
  }));
  const samples = new Float32Array(
    Math.max(0, ...placed.map((one) => one.start + one.samples.length)),
  );
  placed.forEach((one) => {
    samples.set(one.samples, one.start);
  });
  return { samples, rate };
}

/** 16 ビットの WAV */
export function toWav({ samples, rate }: Sound): Uint8Array<ArrayBuffer> {
  const HEAD = 44;
  const bytes = new Uint8Array(HEAD + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const text = new TextEncoder();
  bytes.set(text.encode('RIFF'), 0);
  view.setUint32(4, bytes.length - 8, true);
  bytes.set(text.encode('WAVEfmt '), 8);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  bytes.set(text.encode('data'), 36);
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((value, index) => {
    view.setInt16(HEAD + index * 2, Math.round(Math.max(-1, Math.min(1, value)) * 32_767), true);
  });
  return bytes;
}
