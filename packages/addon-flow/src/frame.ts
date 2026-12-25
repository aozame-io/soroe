/** What stands in the box of a screen: its story, made smaller, or words in its place. */
import { navigate, storyFrame } from '@soroe/soroe/preview-api';

import { h } from './dom';
import type { Screen, ScreenStory } from './flow';
import { scaleOf } from './layout';

import css from './page.module.css';

export const cls = (...names: string[]): string => names.map((n) => css[n] ?? '').join(' ');

/** Shows the story in the catalog; with a modifier key, or without the catalog, it is a plain link. */
export function openStory(link: HTMLAnchorElement, id: () => string): void {
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || globalThis.parent === globalThis.window) return;
    e.preventDefault();
    navigate({ storyId: id() });
  });
}

export const emptyFrame = (text: string): HTMLElement =>
  h('div', { class: cls('frame', 'is-empty') }, h('p', {}, text));

/** The story of a screen in a window of its own size, made smaller. A click opens the story. */
export function smallScreen({ label, size }: Screen, { id, until }: ScreenStory): HTMLElement {
  const frame = storyFrame(id, { until });
  frame.title = label;
  frame.tabIndex = -1;
  Object.assign(frame.style, {
    width: `${String(size.width)}px`,
    height: `${String(size.height)}px`,
    transform: `scale(${String(scaleOf(size))})`,
  });
  const cover = h('a', {
    class: cls('cover'),
    href: `./?path=/story/${id}`,
    target: '_top',
    tabindex: '-1',
    'aria-hidden': 'true',
  });
  openStory(cover, () => id);
  return h('div', { class: cls('frame') }, frame, cover);
}
