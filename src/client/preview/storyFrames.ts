/**
 * Stories in iframes of their own on a page of an addon (`storyFrame()` of the preview API). A story
 * with a play function takes the keyboard focus while it plays, so two at once would type into each
 * other: these load one after another.
 */
import { listenToPreview, type ToManager } from '../channel';

/** A play function that takes longer keeps the others waiting no more. */
const LONGEST_PLAY = 15_000;

const isOver = (msg: ToManager): boolean =>
  msg.type === 'storyError' ||
  (msg.type === 'playStatus' && (msg.status === 'passed' || msg.status === 'failed'));

/** Resolves when the story in the frame has played, or the frame is gone. */
function played(frame: HTMLIFrameElement): Promise<void> {
  return new Promise((resolve) => {
    const limit = Date.now() + LONGEST_PLAY;
    const stop = listenToPreview((msg, { source }) => {
      if (source === frame.contentWindow && isOver(msg)) done();
    });
    const timer = setInterval(() => {
      if (!frame.isConnected || Date.now() > limit) done();
    }, 200);
    const done = (): void => {
      stop();
      clearInterval(timer);
      resolve();
    };
  });
}

async function playIn(frame: HTMLIFrameElement, src: string): Promise<void> {
  if (!frame.isConnected) return; // another page is shown by now
  const before = document.activeElement;
  const over = played(frame);
  frame.src = src;
  await over;
  // Give the focus back to where the reader was
  if (document.activeElement !== frame) return;
  frame.blur();
  if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
}

async function after(before: Promise<void>, task: () => Promise<void>): Promise<void> {
  await before;
  await task();
}

let turn = Promise.resolve();

/** An iframe that loads `src` once it is on the page and near the visible part. */
export function lazyFrame(src: string, plays: boolean): HTMLIFrameElement {
  const frame = document.createElement('iframe');
  if (!plays) {
    frame.loading = 'lazy';
    frame.src = src;
    return frame;
  }
  const seen = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      turn = after(turn, () => playIn(frame, src));
    },
    { rootMargin: '100%' },
  );
  seen.observe(frame);
  return frame;
}
