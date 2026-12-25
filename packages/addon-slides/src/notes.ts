/**
 * The speaker's window: the notes of the slide that shows, what comes next, and a clock. The deck writes
 * into it (it is an empty page of the same origin), so the two cannot get out of step.
 */
import { elapsed } from './slides';
import { t, uiLanguage } from './texts';

/** What the window shows for one slide. */
type NotesView = {
  /** "Slide 3 of 12" */
  place: string;
  /** The notes of the slide; copies, so that the slide keeps its own. */
  notes: Node[];
  /** The title of the next slide, when there is one. */
  next: string | undefined;
};

export type NotesWindow = {
  show: (view: NotesView) => void;
  close: () => void;
  /** The window is still there (the speaker may have closed it). */
  open: () => boolean;
};

/** The window has no style sheet of the catalog: system colors, in the scheme of the device. */
const STYLE = `
  :root { color-scheme: light dark; font: 20px/1.5 system-ui, sans-serif; }
  body { margin: 0; padding: 24px 32px; }
  header { display: flex; gap: 24px; align-items: baseline; justify-content: space-between; font-size: 16px; opacity: 0.75; }
  time { font-variant-numeric: tabular-nums; }
  main { margin: 24px 0; font-size: 26px; }
  main > * { margin: 0 0 16px; }
  .none { opacity: 0.6; }
  footer { display: flex; gap: 16px; align-items: center; padding-top: 16px; border-top: 1px solid; font-size: 16px; }
  footer p { flex: 1; margin: 0; }
  button { min-width: 44px; min-height: 36px; font: inherit; cursor: pointer; }
`;

/**
 * Opens the window. `go` moves the deck from there: its buttons, and the same keys as on the deck.
 * Nothing is returned when the browser keeps the window from opening.
 */
export function openNotes(
  go: (move: 'next' | 'previous') => void,
  onKey: (e: KeyboardEvent) => void,
): NotesWindow | undefined {
  const win = window.open('', 'soroe-slides-notes', 'popup,width=640,height=480');
  if (win === null) return undefined;
  const doc = win.document;
  doc.title = t('Speaker notes');
  doc.documentElement.lang = uiLanguage();
  const style = doc.createElement('style');
  style.textContent = STYLE;
  doc.head.replaceChildren(style);

  const place = doc.createElement('span');
  place.setAttribute('role', 'status');
  const clock = doc.createElement('time');
  clock.title = t('Time since the window was opened');
  const header = doc.createElement('header');
  header.append(place, clock);
  const main = doc.createElement('main');
  const next = doc.createElement('p');
  const button = (label: string, text: string, move: 'next' | 'previous'): HTMLButtonElement => {
    const el = doc.createElement('button');
    el.type = 'button';
    el.textContent = text;
    el.title = label;
    el.setAttribute('aria-label', label);
    el.addEventListener('click', () => {
      go(move);
    });
    return el;
  };
  const footer = doc.createElement('footer');
  footer.append(
    next,
    button(t('Previous slide'), '←', 'previous'),
    button(t('Next slide'), '→', 'next'),
  );
  // The browser gives a window that is open already again: with another body, the keys it had are gone
  const body = doc.createElement('body');
  body.append(header, main, footer);
  body.addEventListener('keydown', onKey);
  doc.body.replaceWith(body);

  const began = Date.now();
  const tick = (): void => {
    clock.textContent = elapsed(Date.now() - began);
  };
  tick();
  const timer = setInterval(tick, 1000);

  return {
    show(view) {
      place.textContent = view.place;
      if (view.notes.length === 0) {
        const none = doc.createElement('p');
        none.className = 'none';
        none.textContent = t('No notes for this slide.');
        main.replaceChildren(none);
      } else main.replaceChildren(...view.notes.map((n) => doc.importNode(n, true)));
      next.textContent =
        view.next === undefined ? t('Last slide') : t('Next: {title}', { title: view.next });
    },
    close() {
      clearInterval(timer);
      win.close();
    },
    open: () => !win.closed,
  };
}
