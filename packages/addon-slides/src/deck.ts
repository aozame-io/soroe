/**
 * Shows a docs page as slides. The page stays as it was drawn: its elements are not moved (the renderer
 * that drew them may come back to them), they only get marks that the style sheet reads.
 */
import { afterMove, clampSlide, fit, moveOf, slidesOf, type Move } from './slides';
import { t, type Text } from './texts';

import css from './deck.module.css';

/** A slide is laid out for this window and then made to fit: text has the same size in every room. */
const STAGE = { width: 1280, height: 720 };
/** The room that the bar under the slide takes. */
const BAR = 56;
/** Room left free around the slide. */
const MARGIN = 24;

const cls = (name: string): string => css[name] ?? '';

const ICONS = {
  previous: 'M10 3 5 8l5 5',
  next: 'm6 3 5 5-5 5',
  page: 'M4 2.5h8v11H4zM6 5.5h4M6 8h4M6 10.5h2.5',
  slides: 'M2 3.5h12v8H2zM5.5 14h5M8 11.5V14',
  full: 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10',
};

function icon(name: keyof typeof ICONS): SVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const el = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({
    viewBox: '0 0 16 16',
    width: '16',
    height: '16',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.5',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }))
    el.setAttribute(k, v);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name]);
  el.append(path);
  return el;
}

function button(name: keyof typeof ICONS, label: Text, onClick: () => void): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = cls('button');
  el.append(icon(name));
  el.title = t(label);
  el.setAttribute('aria-label', t(label));
  el.addEventListener('click', onClick);
  return el;
}

function relabel(el: HTMLButtonElement, name: keyof typeof ICONS, label: Text): void {
  el.replaceChildren(icon(name));
  el.title = t(label);
  el.setAttribute('aria-label', t(label));
}

/** The focus is on something that takes keys itself: a control of a story, a link, a field. */
function onControl(e: Event, bar: HTMLElement): 'none' | 'ours' | 'theirs' {
  const target = e.composedPath()[0] ?? e.target;
  if (!(target instanceof Element)) return 'none';
  const control = target.closest(
    'input, textarea, select, button, a[href], summary, [tabindex], [contenteditable], [role]',
  );
  if (control === null || control === document.body) return 'none';
  return bar.contains(control) ? 'ours' : 'theirs';
}

/** Where the deck was left, so that saving the file (which draws the page again) stays on the slide. */
const keyOf = (pageId: string): string => `soroe-slides:${pageId}`;

function remembered(pageId: string): number {
  const fromHash = /^#(?<n>\d+)$/u.exec(location.hash)?.groups?.['n'];
  try {
    const stored = fromHash ?? sessionStorage.getItem(keyOf(pageId));
    return stored === null ? 0 : Number(stored) - 1;
  } catch {
    return 0; // storage is closed to this page
  }
}

function remember(pageId: string, slide: number): void {
  try {
    sessionStorage.setItem(keyOf(pageId), String(slide + 1));
  } catch {
    // storage is closed to this page: the deck opens on its first slide next time
  }
  // On its own (not inside the catalog) the address says the slide, so that a link leads to it
  if (globalThis.parent === globalThis.window)
    history.replaceState(history.state, '', `#${String(slide + 1)}`);
}

/** Shows the docs page that is on screen as a deck. Returns what turns it back into the page. */
export function showDeck(pageId: string): () => void {
  const article = document.querySelector<HTMLElement>('#docs-root article');
  if (article === null) return () => undefined;
  const slides = slidesOf([...article.children]);
  const lines = [...article.children].filter((el) => el.tagName === 'HR');
  const others = [...(article.parentElement?.children ?? [])].filter(
    (el): el is HTMLElement => el !== article && el instanceof HTMLElement,
  );

  let now = clampSlide(remembered(pageId), slides.length);
  let asPage = slides.length === 0;
  /** The deck was let go: the page gets back what it had. */
  let gone = false;

  const backdrop = document.createElement('div');
  backdrop.className = cls('backdrop');
  const count = document.createElement('span');
  count.className = cls('count');
  count.setAttribute('role', 'status');
  const progress = document.createElement('div');
  progress.className = cls('progress');
  const bar = document.createElement('div');
  bar.className = cls('bar');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', t('Slides'));

  function place(): void {
    const room = { width: innerWidth - 2 * MARGIN, height: innerHeight - BAR - 2 * MARGIN };
    article?.style.setProperty('--slide-scale', String(fit(room, STAGE)));
  }

  function draw(): void {
    if (article === null) return;
    article.classList.toggle(cls('stage'), !asPage);
    article.classList.toggle(cls('handout'), asPage && !gone);
    backdrop.hidden = asPage;
    bar.classList.toggle(cls('is-page'), asPage);
    for (const el of others) {
      el.classList.toggle(cls('off'), !asPage);
      el.classList.toggle(cls('beside'), !gone);
    }
    for (const el of lines) el.classList.toggle(cls('off'), !asPage);
    for (const [i, slide] of slides.entries())
      for (const el of slide) {
        el.classList.toggle(cls('off'), !asPage && i !== now);
        el.classList.toggle(cls('is-title'), !asPage && i === 0);
      }
    count.textContent = t('Slide {n} of {count}', {
      n: String(now + 1),
      count: String(slides.length),
    });
    progress.style.setProperty('--slide-progress', String((now + 1) / slides.length));
    previous.disabled = now === 0;
    next.disabled = now === slides.length - 1;
    for (const el of [previous, next, count, full, progress]) el.hidden = asPage;
    relabel(mode, asPage ? 'slides' : 'page', asPage ? 'Show as slides' : 'Read as a page');
    place();
  }

  function go(move: Exclude<Move, 'fullscreen'>): void {
    now = afterMove(move, now, slides.length);
    remember(pageId, now);
    draw();
  }

  /** Without leave to fill the screen (an iframe that may not), the deck opens in a tab of its own. */
  function toggleFull(): void {
    if (document.fullscreenElement instanceof Element) void document.exitFullscreen();
    else if (document.fullscreenEnabled) void document.documentElement.requestFullscreen();
    else window.open(`${location.pathname}${location.search}#${String(now + 1)}`, '_blank');
  }

  const previous = button('previous', 'Previous slide', () => {
    go('previous');
  });
  const next = button('next', 'Next slide', () => {
    go('next');
  });
  const mode = button('page', 'Read as a page', () => {
    asPage = !asPage;
    draw();
    if (asPage) slides[now]?.[0]?.scrollIntoView();
  });
  const full = button('full', 'Full screen', toggleFull);

  if (slides.length === 0) {
    const empty = document.createElement('p');
    empty.className = cls('empty');
    empty.textContent = t('This page has no slides yet. Cut it into slides with lines (---).');
    article.prepend(empty);
    return () => {
      empty.remove();
    };
  }

  bar.append(previous, count, next, mode, full);
  article.before(backdrop);
  article.after(progress, bar);

  function onKey(e: KeyboardEvent): void {
    if (asPage || article?.isConnected !== true) return;
    const where = onControl(e, bar);
    if (where === 'theirs') return;
    const move = moveOf(e, where === 'ours');
    if (move === undefined) return;
    // The catalog has shortcuts of its own on these keys (F, the arrows): the deck comes first
    e.preventDefault();
    e.stopPropagation();
    if (move === 'fullscreen') toggleFull();
    else go(move);
  }
  function onFull(): void {
    const on = document.fullscreenElement instanceof Element;
    bar.classList.toggle(cls('is-full'), on);
    relabel(full, 'full', on ? 'Leave full screen' : 'Full screen');
    place();
  }

  document.addEventListener('keydown', onKey, true);
  document.addEventListener('fullscreenchange', onFull);
  addEventListener('resize', place);
  draw();

  return () => {
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('fullscreenchange', onFull);
    removeEventListener('resize', place);
    asPage = true;
    gone = true;
    draw();
    for (const el of [backdrop, progress, bar]) el.remove();
    article.style.removeProperty('--slide-scale');
  };
}
