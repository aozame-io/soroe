/**
 * Shows a docs page as slides. The page stays as it was drawn: its elements are not moved (the renderer
 * that drew them may come back to them), they only get marks that the style sheet reads.
 */
import { button, relabel } from './bar';
import { openNotes, type NotesWindow } from './notes';
import { toSheets } from './paper';
import { readDeck, titleOf } from './parts';
import { remember, remembered } from './place';
import { afterStep, clampSlide, fit, moveOf, themeName, type Go, type Place } from './slides';
import { t } from './texts';
import { wardrobe } from './wardrobe';

import css from './deck.module.css';

/** A slide is laid out for this window and then made to fit: text has the same size in every room. */
const STAGE = { width: 1280, height: 720 };
/** The room that the bar under the slide takes. */
const BAR = 56;
/** Room left free around the slide. */
const MARGIN = 24;

/** The themes of the style sheet: they follow the catalog's own colors. */
const IN_SHEET = new Set(['light', 'dark', 'accent']);

const cls = (name: string): string => css[name] ?? '';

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

/**
 * The speaker's window and the deck it follows. They outlive one drawing of the page: saving the file draws
 * the page again, and the window stays open for the deck that comes then.
 */
let notesWindow: NotesWindow | undefined;
let live: { go: (move: Go) => void; key: (e: KeyboardEvent) => void } | undefined;

/** Closes the speaker's window: something other than a deck was opened. */
export function closeNotes(): void {
  notesWindow?.close();
  notesWindow = undefined;
}

export type DeckOptions = {
  /** The theme of every slide that names none (`parameters.slides.theme`). */
  theme?: unknown;
};

/** Shows the docs page that is on screen as a deck. Returns what turns it back into the page. */
export function showDeck(pageId: string, options: DeckOptions = {}): () => void {
  const article = document.querySelector<HTMLElement>('#docs-root article');
  if (article === null) return () => undefined;
  const deckTheme = themeName(options.theme);
  const { slides, notes, hidden, steps, themes, layouts } = readDeck(article, deckTheme);
  const stepCounts = steps.map((s) => s.length);
  const noteNodes = notes.map((of) => of.flatMap((el) => [...el.childNodes]));
  const lines = [...article.children].filter((el) => el.tagName === 'HR');
  const others = [...(article.parentElement?.children ?? [])].filter(
    (el): el is HTMLElement => el !== article && el instanceof HTMLElement,
  );

  const first = clampSlide(remembered(pageId), slides.length);
  let at: Place = { slide: first, step: stepCounts[first] ?? 0 };
  let asPage = slides.length === 0;
  /** The deck was let go: the page gets back what it had. */
  let gone = false;
  /** Puts the slides back from their sheets of paper; set while the printing goes on. */
  let unsheet: (() => void) | undefined;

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

  const placeText = (): string =>
    t('Slide {n} of {count}', { n: String(at.slide + 1), count: String(slides.length) });

  function showNotes(): void {
    if (notesWindow?.open() !== true) return;
    const next = slides[at.slide + 1];
    notesWindow.show({
      place: placeText(),
      notes: noteNodes[at.slide] ?? [],
      next: next === undefined ? undefined : titleOf(next),
    });
  }

  const { dress, varsOf, load } = wardrobe(article);
  async function loadThemes(): Promise<void> {
    await load();
    if (!gone && unsheet === undefined) draw();
  }
  if (themes.some((name) => name !== undefined && !IN_SHEET.has(name))) void loadThemes();

  function draw(): void {
    if (article === null) return;
    article.classList.toggle(cls('stage'), !asPage);
    article.classList.toggle(cls('handout'), asPage && !gone);
    const theme = asPage ? undefined : themes[at.slide];
    if (theme === undefined) delete article.dataset['slideTheme'];
    else article.dataset['slideTheme'] = theme;
    dress(theme);
    const layout = asPage ? undefined : layouts[at.slide];
    if (layout === undefined) delete article.dataset['slideLayout'];
    else article.dataset['slideLayout'] = layout;
    backdrop.hidden = asPage;
    bar.classList.toggle(cls('is-page'), asPage);
    for (const el of others) {
      el.classList.toggle(cls('off'), !asPage);
      el.classList.toggle(cls('beside'), !gone);
    }
    for (const el of lines) el.classList.toggle(cls('off'), !asPage);
    for (const [i, slide] of slides.entries()) {
      for (const el of slide) {
        el.classList.toggle(cls('off'), !asPage && i !== at.slide);
        el.classList.toggle(cls('is-title'), !asPage && i === 0);
      }
      for (const [j, el] of (steps[i] ?? []).entries())
        el.classList.toggle(cls('waiting'), !asPage && i === at.slide && j >= at.step);
    }
    // The notes are for the speaker's window only
    for (const el of hidden) el.classList.toggle(cls('note'), !gone);
    count.textContent = placeText();
    progress.style.setProperty('--slide-progress', String((at.slide + 1) / slides.length));
    previous.disabled = at.slide === 0 && at.step === 0;
    next.disabled = at.slide === slides.length - 1 && at.step >= (stepCounts[at.slide] ?? 0);
    for (const el of [previous, next, count, full, speaker, progress]) el.hidden = asPage;
    relabel(mode, asPage ? 'slides' : 'page', asPage ? 'Show as slides' : 'Read as a page');
    place();
    showNotes();
  }

  function go(move: Go): void {
    at = afterStep(move, at, stepCounts);
    remember(pageId, at.slide);
    draw();
  }

  /** Without leave to fill the screen (an iframe that may not), the deck opens in a tab of its own. */
  function toggleFull(): void {
    if (document.fullscreenElement instanceof Element) void document.exitFullscreen();
    else if (document.fullscreenEnabled) void document.documentElement.requestFullscreen();
    else
      globalThis.open(`${location.pathname}${location.search}#${String(at.slide + 1)}`, '_blank');
  }

  function toggleNotes(): void {
    if (notesWindow?.open() === true) {
      closeNotes();
      return;
    }
    notesWindow = openNotes(
      (move) => live?.go(move),
      (e) => live?.key(e),
    );
    // Said where the place stands, until the deck moves on
    if (notesWindow === undefined) count.textContent = t('Pop-ups are blocked');
    showNotes();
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
    if (asPage) slides[at.slide]?.[0]?.scrollIntoView();
  });
  const full = button('full', 'Full screen', toggleFull);
  const speaker = button('notes', 'Speaker notes', toggleNotes);

  if (slides.length === 0) {
    const empty = document.createElement('p');
    empty.className = cls('empty');
    empty.textContent = t('This page has no slides yet. Cut it into slides with lines (---).');
    article.prepend(empty);
    return () => {
      empty.remove();
    };
  }

  // Without notes in the deck there is no button for them (N still opens the window, for its clock)
  bar.append(
    previous,
    count,
    next,
    mode,
    full,
    ...(notes.some((n) => n.length > 0) ? [speaker] : []),
  );
  article.before(backdrop);
  article.after(progress, bar);

  /** Does what a key means on a deck. `true`: the key was the deck's. */
  function act(e: KeyboardEvent, spaceIsTheirs: boolean): boolean {
    const move = moveOf(e, spaceIsTheirs);
    if (move === undefined) return false;
    if (move === 'fullscreen') toggleFull();
    else if (move === 'notes') toggleNotes();
    else go(move);
    return true;
  }
  function onKey(e: KeyboardEvent): void {
    if (asPage || article?.isConnected !== true) return;
    const where = onControl(e, bar);
    if (where === 'theirs') return;
    if (!act(e, where === 'ours')) return;
    // The catalog has shortcuts of its own on these keys (F, the arrows): the deck comes first
    e.preventDefault();
    e.stopPropagation();
  }
  function onFull(): void {
    const on = document.fullscreenElement instanceof Element;
    bar.classList.toggle(cls('is-full'), on);
    relabel(full, 'full', on ? 'Leave full screen' : 'Full screen');
    place();
  }

  /** On paper every slide is a sheet of its own, with its own theme and layout. */
  function onPrint(e: Event): void {
    unsheet?.();
    unsheet = undefined;
    const sheets = e.type === 'beforeprint' && !asPage && !gone;
    if (sheets) {
      const looks = slides.map((_, i) => ({
        theme: themes[i],
        layout: layouts[i],
        vars: varsOf(themes[i]),
      }));
      const classes = { sheet: `${cls('stage')} ${cls('sheet')}`, away: cls('away') };
      unsheet = toSheets(slides, looks, at.slide, classes);
    }
    article?.classList.toggle(cls('paper'), sheets);
    if (!sheets) {
      if (!gone) draw();
      return;
    }
    // The article only holds the sheets now. What it wore would reach into every one of them
    article?.classList.remove(cls('stage'));
    dress(undefined);
    delete article?.dataset['slideTheme'];
    delete article?.dataset['slideLayout'];
  }

  const mine = {
    go,
    /** A key pressed in the speaker's window. F stays here: that window cannot fill the deck's screen. */
    key: (e: KeyboardEvent): void => {
      if (asPage || moveOf(e, false) === 'fullscreen') return;
      if (act(e, false)) e.preventDefault();
    },
  };
  live = mine;
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('fullscreenchange', onFull);
  addEventListener('resize', place);
  addEventListener('beforeprint', onPrint);
  addEventListener('afterprint', onPrint);
  draw();

  return () => {
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('fullscreenchange', onFull);
    removeEventListener('resize', place);
    removeEventListener('beforeprint', onPrint);
    removeEventListener('afterprint', onPrint);
    if (live === mine) live = undefined;
    unsheet?.();
    unsheet = undefined;
    article.classList.remove(cls('paper'));
    asPage = true;
    gone = true;
    draw();
    for (const el of [backdrop, progress, bar]) el.remove();
    article.style.removeProperty('--slide-scale');
  };
}
