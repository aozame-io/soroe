/**
 * An embedded story (`embed=true`) tells the page around it how large it is, so that the page can fit
 * the iframe: another origin cannot look inside. The message is public (docs/sharing/embed.md).
 */
import { onStory } from '../../../story/run/hub';
import { previewQuery } from '../../common/urlQuery';
import { around, besideRoot, boxesIn, reachable } from '../boxes';
import { mustFind } from '../dom';
import { shareScroll } from '../scroll';

type StorySize = {
  type: 'soroe/story-size';
  id: string;
  /** The smallest window that holds the story with the space around it, in CSS pixels. */
  width: number;
  height: number;
};

const px = (value: string): number => Number.parseFloat(value) || 0;

/** Where the page ends below the root: also a margin that hangs out of it, which no box shows. */
function endOfFlow(root: Element): number {
  const mark = document.createElement('div');
  mark.style.display = 'flow-root';
  root.after(mark);
  const { bottom } = mark.getBoundingClientRect();
  mark.remove();
  const { paddingBottom, marginBottom } = getComputedStyle(document.body);
  return bottom + globalThis.scrollY + px(paddingBottom) + px(marginBottom);
}

function withMargins(el: Element): DOMRect {
  const { left, top, width, height } = el.getBoundingClientRect();
  const { marginLeft, marginRight } = getComputedStyle(el);
  const before = px(marginLeft);
  return new DOMRect(left - before, top, before + width + px(marginRight), height);
}

/** The boxes of the story, and of its text that is in no element. */
function boxesOf(root: Element): DOMRect[] {
  const all = document.createRange();
  all.selectNodeContents(root);
  return [
    ...all.getClientRects(),
    ...[...root.children].map((el) => withMargins(el)),
    ...besideRoot(root).flatMap((el) => boxesIn(el)),
  ].filter((box) => reachable(box));
}

function sizeOf(root: Element): { width: number; height: number } {
  const boxes = boxesOf(root);
  const { left, top, right, bottom } = around(boxes.length > 0 ? boxes : [new DOMRect()]);
  const [body, own] = [getComputedStyle(document.body), getComputedStyle(root)];
  const beside =
    px(body.marginLeft) +
    px(body.paddingLeft) +
    px(own.paddingLeft) +
    px(own.paddingRight) +
    px(body.paddingRight) +
    px(body.marginRight);
  // Centered, the page is at least as high as the window, and the root is in its middle
  const isCentered = document.body.dataset['layout'] === 'centered';
  const height = isCentered
    ? Math.max(root.getBoundingClientRect().height, bottom - top)
    : Math.max(endOfFlow(root), bottom + globalThis.scrollY);
  return {
    width: Math.ceil(right - left + beside),
    height: Math.ceil(height),
  };
}

/** Sends the size each time that the story is drawn, and when it changes by itself (a picture came). */
function tellSize(page: Window): void {
  const root = mustFind('#storybook-root');
  let shown: string | undefined;
  let last = '';
  let before = { width: 0, height: 0 };
  const tell = (): void => {
    if (shown === undefined) return;
    const size: StorySize = { type: 'soroe/story-size', id: shown, ...sizeOf(root) };
    before = { width: innerWidth, height: innerHeight };
    const text = JSON.stringify(size);
    if (text === last) return;
    last = text;
    // To any page: the size is all that it learns
    page.postMessage(size, '*');
  };
  onStory('rendered', ({ id }) => {
    shown = id;
    tell();
  });
  new ResizeObserver(() => {
    // Only the height of the window is new: the page followed the size. A story as high as its window
    // (100vh) would ask for more each time
    const followed = innerWidth === before.width && innerHeight !== before.height;
    before = { width: innerWidth, height: innerHeight };
    if (!followed) tell();
  }).observe(root);
}

/** What a story in an iframe does for the page around it. */
export function servePage(page: Window): void {
  shareScroll(page);
  if (previewQuery(location.search).embed !== undefined) tellSize(page);
}
