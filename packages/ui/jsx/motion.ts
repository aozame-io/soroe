/**
 * Motion that CSS alone cannot do: from where something was to where it is now, and out of the page
 * before it is taken away. The lengths are the tokens of the page, 0 for those who asked for less
 * motion. Without `animate` (a test, a server) everything is where it belongs at once.
 */

/** How long a motion token is in ms where `el` is. */
export function motionMs(el: Element, name: 'fast' | 'slow'): number {
  const value = getComputedStyle(el).getPropertyValue(`--soroe-motion-${name}`).trim();
  const amount = Number.parseFloat(value);
  if (Number.isNaN(amount)) return 0;
  return value.endsWith('ms') ? amount : amount * 1000;
}

function play(
  el: Element,
  name: 'fast' | 'slow',
  frames: Keyframe[],
  options: KeyframeAnimationOptions = {},
): Animation | undefined {
  // Not in every DOM, whatever the types say
  if (!('animate' in el)) return undefined;
  const duration = motionMs(el, name);
  return duration > 0
    ? el.animate(frames, { duration, easing: 'ease-out', ...options })
    : undefined;
}

export type Tops = ReadonlyMap<Element, number>;

/** Where the children of a list are now, those that are still on their way where they are seen. */
export const topsOf = (list: Element): Tops =>
  new Map([...list.children].map((el) => [el, el.getBoundingClientRect().top]));

const glides = new WeakMap<Element, Animation>();

/** Lets the children of a list that were at `before` go from there to their new places. */
export function glide(list: Element, before: Tops): void {
  [...list.children].forEach((el) => {
    glides.get(el)?.cancel();
  });
  const now = topsOf(list);
  now.forEach((top, el) => {
    const from = before.get(el);
    if (from === undefined || Math.abs(from - top) < 1) return;
    const animation = play(el, 'fast', [
      { translate: `0 ${String(from - top)}px` },
      { translate: '0 0' },
    ]);
    if (animation !== undefined) glides.set(el, animation);
  });
}

const chosen = new WeakMap<Element, Element>();

/**
 * Tells that `to` is now the chosen one of its group. Its mark (the `::after`) comes from the one that
 * was chosen before.
 */
export function slideMark(group: Element, to: Element): void {
  const from = chosen.get(group);
  chosen.set(group, to);
  if (from === undefined || from === to || !group.contains(from)) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (a.width === 0 || b.width === 0) return;
  play(
    to,
    'fast',
    [
      {
        transform: `translate(${String(a.left - b.left)}px, ${String(a.top - b.top)}px) scaleX(${String(a.width / b.width)})`,
        transformOrigin: '0 0',
      },
      { transform: 'none', transformOrigin: '0 0' },
    ],
    { pseudoElement: '::after' },
  );
}

/** What was given to `leave` and is not gone yet. */
const leaving = new WeakSet<Element>();
/** How long an app has to take it out of the page before it shows again, in ms. */
const KEPT_AFTER = 100;

/**
 * Fades out, then calls `done`, which takes it out of the page. Nothing in it can be pressed on the
 * way, so that an `Undo` runs once, and asked twice it goes once.
 */
export function leave(el: HTMLElement | null, done: () => void): void {
  if (el === null) {
    done();
    return;
  }
  if (leaving.has(el)) return;
  const animation = play(el, 'fast', [{ opacity: 0, translate: '0 var(--soroe-space-m)' }], {
    fill: 'forwards',
  });
  if (animation === undefined) {
    done();
    return;
  }
  leaving.add(el);
  el.inert = true;
  // Not `finished`: in a tab that is not seen the clock of animations may stand still
  setTimeout(
    () => {
      done();
      setTimeout(() => {
        leaving.delete(el);
        el.inert = false;
        animation.cancel();
      }, KEPT_AFTER);
    },
    motionMs(el, 'fast'),
  );
}
