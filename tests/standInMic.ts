/** A stand-in for the microphone that a test holds, for the parts that record. */
import { mock } from 'bun:test';

import type { Capture, CaptureOptions, Recording } from '../packages/ui/jsx/index';
import { flush } from './dom';

/** A microphone that the test holds: it tells levels when asked, and writes down how it ended. */
export function standIn(seconds = 12) {
  const ended: string[] = [];
  const asked: CaptureOptions[] = [];
  const stream = {} as MediaStream;
  const recording: Recording = {
    blob: new Blob(['abc'], { type: 'audio/webm' }),
    type: 'audio/webm',
    extension: 'webm',
    seconds,
    levels: [0.2, 0.8, 0.4],
  };
  const capture = mock((options: CaptureOptions): Promise<Capture> => {
    asked.push(options);
    return Promise.resolve({
      stream,
      stop: () => {
        ended.push('stop');
        return Promise.resolve(recording);
      },
      cancel: () => {
        ended.push('cancel');
      },
    });
  });
  const level = async (value: number, at: number): Promise<void> => {
    asked.at(-1)?.onLevel?.(value, at);
    await flush();
  };
  return { capture, ended, asked, stream, recording, level };
}
