/**
 * What the reader sees over the canvas between choosing a story and its first drawing: nothing for a
 * moment, then a line and the story's name, then a way out. And what stands there when the preview
 * or the list of stories did not come at all, where the canvas would stay empty without a word.
 */
import { jsx, render } from '#preact';
import { toggleClass } from '#ui';

import { FailedSign, type Failure, WaitSign, type Waiting } from './canvasSign';

import s from './canvasWait.module.css';

/** A quick answer shows nothing: a sign that flashes makes the wait look longer. */
export const QUIET_MS = 300;
/** From here on the reader is offered to load the canvas again. */
export const SLOW_MS = 10_000;
/** A script of the page may fail and the preview start all the same (a blocked analytics script). */
export const FAILED_MS = 1000;

export type CanvasWait = {
  /** Something was asked of the canvas. While it is still waiting, only the name changes. */
  start: (waiting: Waiting) => void;
  /** The canvas shows what was asked for, or its own error. */
  done: () => void;
  /** The preview runs after all: a maybe was wrong. `true`: it was already shown, and is taken away. */
  recover: () => boolean;
  /** What was asked for will not come. `after` leaves the preview time to prove it wrong. */
  fail: (failure: Failure, after?: number) => void;
};

/** Draws in `host`, which stays on the page: a screen reader only reads what appears in a place it knows. */
export function canvasWait(host: HTMLElement): CanvasWait {
  toggleClass(host, s['wait'], true);
  host.setAttribute('role', 'status');
  let timers: ReturnType<typeof setTimeout>[] = [];
  let waiting: Waiting | undefined;
  let stage: 'quiet' | 'shown' | 'slow' = 'quiet';
  let failing: ReturnType<typeof setTimeout> | undefined;
  let hasFailed = false;
  let isMaybe = false;

  const draw = (): void => {
    if (waiting !== undefined && stage !== 'quiet')
      render(jsx(WaitSign, { p: waiting, slow: stage === 'slow' }), host);
  };
  const reach = (next: 'shown' | 'slow') => (): void => {
    stage = next;
    draw();
  };
  const stop = (): void => {
    timers.forEach((timer) => {
      clearTimeout(timer);
    });
    clearTimeout(failing);
    timers = [];
    failing = undefined;
    waiting = undefined;
    hasFailed = false;
    stage = 'quiet';
  };
  return {
    start: (next) => {
      const isNew = waiting === undefined;
      waiting = next;
      hasFailed = false;
      if (!isNew) {
        draw();
        return;
      }
      render(null, host);
      timers = [setTimeout(reach('shown'), QUIET_MS), setTimeout(reach('slow'), SLOW_MS)];
    },
    done: () => {
      stop();
      render(null, host);
    },
    recover: () => {
      if (!isMaybe) return false;
      isMaybe = false;
      clearTimeout(failing);
      failing = undefined;
      const wasShown = hasFailed;
      if (wasShown) {
        hasFailed = false;
        render(null, host);
      }
      return wasShown;
    },
    fail: (failure, after = 0) => {
      // The first reason counts, as what fails later often fails because of it; a sure one before a maybe
      if (hasFailed || (failing !== undefined && after > 0)) return;
      clearTimeout(failing);
      isMaybe = after > 0;
      failing = setTimeout(() => {
        stop();
        hasFailed = true;
        render(jsx(FailedSign, { p: failure }), host);
        failure.onShown?.();
      }, after);
    },
  };
}
