/** A microphone for the stories of `Recorder`: it gives levels and an empty file, and hears nothing. */
import type { Capture, CaptureOptions } from '@soroe/ui/preact';

import { range } from './range';

/** A voice that says a few words, as levels from 0 to 1. */
export const LEVELS: number[] = Array.from({ length: 96 }, (_, at) => {
  const word = Math.sin(at / 5) ** 2;
  const breath = at % 24 < 4 ? 0.1 : 1;
  return Math.round((0.15 + 0.75 * word * Math.abs(Math.sin(at * 1.7))) * breath * 100) / 100;
});

/** A second of silence as a WAV file, so that the browser has something it can play. */
function silence(): Blob {
  const rate = 8000;
  const bytes = new Uint8Array(44 + rate).fill(128);
  const view = new DataView(bytes.buffer);
  const text = (at: number, word: string): void => {
    range(0, word.length).forEach((i) => {
      view.setUint8(at + i, word.codePointAt(i) ?? 0);
    });
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + rate, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, 'data');
  view.setUint32(40, rate, true);
  return new Blob([bytes], { type: 'audio/wav' });
}

export function standInMic({ onLevel }: CaptureOptions): Promise<Capture> {
  const started = Date.now();
  const levels: number[] = [];
  const timer = setInterval(() => {
    const level = LEVELS[levels.length % LEVELS.length] ?? 0;
    levels.push(level);
    onLevel?.(level, (Date.now() - started) / 1000);
  }, 50);
  return Promise.resolve({
    stream: new MediaStream(),
    stop: () => {
      clearInterval(timer);
      return Promise.resolve({
        blob: silence(),
        type: 'audio/wav',
        extension: 'wav',
        seconds: (Date.now() - started) / 1000,
        levels,
      });
    },
    cancel: () => clearInterval(timer),
  });
}

/** A browser in which the person said no. */
export function refusedMic(): Promise<Capture> {
  return Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
}
