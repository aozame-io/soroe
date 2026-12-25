/** A card on the page that is turned by hand, and the frames it moves in. */
import { spyOn } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { range } from '../../range';
import { clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

type At = { x?: number; y?: number; t?: number; pointerType?: string };

/** happy-dom's PointerEvent keeps neither the place nor the time it is given: they are set here. */
export function pointer(el: Element, type: string, at: At = {}): void {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const { x = 0, y = 0, t = 0, pointerType = 'touch' } = at;
  Object.assign(event, { clientX: x, clientY: y, pointerId: 1, pointerType });
  Object.defineProperty(event, 'button', { value: 0 });
  Object.defineProperty(event, 'timeStamp', { value: t });
  el.dispatchEvent(event);
}

export const area = (): HTMLElement => one('.soroe-area');
export const angle = (name: 'x' | 'y'): number =>
  Number.parseFloat(area().style.getPropertyValue(`--turn-${name}`));
export const isBack = (): boolean => area().classList.contains('is-back');
export const flip = (): HTMLElement => one('button');

let styles: { mockRestore: () => void } | undefined;

/** Frames that are drawn when the test says so: 60 a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
export const run = (count: number): void => {
  range(0, count).forEach(() => {
    now += 1000 / 60;
    const due = frames;
    frames = [];
    due.forEach((frame) => {
      frame(now);
    });
  });
};
const real = {
  request: globalThis.requestAnimationFrame,
  cancel: globalThis.cancelAnimationFrame,
};

/** How many are asked for: none once everything is at rest. */
export const waiting = (): number => frames.length;

/** For `beforeEach`. */
export function holdFrames(): void {
  frames = [];
  globalThis.requestAnimationFrame = (frame) => frames.push(frame);
  globalThis.cancelAnimationFrame = () => {
    frames = [];
  };
}

/** For `afterEach`: takes the card away too. */
export function letFrames(): void {
  clear();
  styles?.mockRestore();
  styles = undefined;
  globalThis.requestAnimationFrame = real.request;
  globalThis.cancelAnimationFrame = real.cancel;
}

/**
 * The page has a length for motion. Else nothing moves by itself, as for those who asked for that.
 * happy-dom does not give the tokens of the page to what is in it.
 */
export function withMotion(): void {
  const style = globalThis.getComputedStyle;
  styles = spyOn(globalThis, 'getComputedStyle').mockImplementation((el) =>
    Object.assign(style(el), { getPropertyValue: () => '250ms' }),
  );
}

export async function card(props: object = {}): Promise<void> {
  draw(ui.TiltCard, { label: 'Library card', children: 'Front', back: 'Back', ...props });
  await flush();
  Object.defineProperty(area(), 'offsetWidth', { value: 360, configurable: true });
}

/** A pull to the right by `x` px in `ms`, let go at its end. */
export function pull(x: number, ms: number, y = 0): void {
  pointer(area(), 'pointerdown');
  pointer(area(), 'pointermove', { x: 5, t: ms / 4 });
  pointer(area(), 'pointermove', { x: x + 5, y, t: ms });
}
