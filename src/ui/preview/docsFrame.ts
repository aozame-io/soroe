/** How a docs page puts a story on the page: `parameters.docs.story` (`inline`, `height`). */
import { toggleClass } from '#ui';

import { isRecord, stringOr } from '../../shared/guards';
import { h } from './docsParts';

import s from './docs.module.css';

/** How a story is put on the page, as Storybook's `<Story inline height>`. */
export type StoryFrame = { inline?: boolean | undefined; height?: string | number | undefined };

const cssSize = (value: unknown): string | undefined =>
  typeof value === 'number' ? `${String(value)}px` : stringOr(value);

/**
 * Sizes `mount` per `docs.story` and, for `inline: false`, puts the story there in an iframe of its
 * own (100px high unless told otherwise, as in Storybook). Returns whether it did.
 */
export function frameStory(
  mount: HTMLElement,
  story: { id: string; name: string },
  parameter: unknown,
  frame: StoryFrame = {},
): boolean {
  const own = isRecord(parameter) ? parameter : {};
  const height = cssSize(frame.height) ?? cssSize(own['height']);
  if ((frame.inline ?? own['inline'] ?? true) !== false) {
    if (height !== undefined) {
      // A containing block for `position: fixed`, so that an overlay stays inside its story
      Object.assign(mount.style, {
        minHeight: height,
        transform: 'translateZ(0)',
        overflow: 'auto',
      });
    }
    return false;
  }
  toggleClass(mount, s['is-framed'], true);
  mount.style.height = height ?? cssSize(own['iframeHeight']) ?? '100px';
  const params = new URLSearchParams({ viewMode: 'story', id: story.id });
  mount.append(
    h('iframe', {
      id: `iframe--${story.id}`,
      title: story.name,
      src: `iframe.html?${params.toString()}`,
      loading: 'lazy',
      allow: 'fullscreen',
    }),
  );
  return true;
}
