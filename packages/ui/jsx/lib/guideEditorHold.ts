/** Keeps the panel of the guide editor over the page, and tells what is done in it. */
import { holdLayer, ringAt } from './guideLayer';
import { holdPick, nameOfPicked, type GuidePick } from './guidePick';
import { findTarget } from './guideTarget';

/**
 * Says at a button what it does, and the panel listens for all of them: React hears nothing from what
 * is in a dialog outside its root, and the panel goes into every dialog that opens.
 */
export const does = (what: string): Record<string, string> => ({ 'data-guide-does': what });

export type EditorParts = { home: HTMLElement; panel: HTMLElement; ring: HTMLElement };

export type EditorEvents = {
  /** What the step that is edited points at. */
  target: () => string | undefined;
  /** A button of the panel was pressed: what it says it does. */
  onDo: (what: string) => void;
  onField: (name: string, value: string) => void;
  /** What people call the thing that the step points at, or nothing while it is not on the screen. */
  onFound: (name: string | undefined) => void;
};

export type EditorHold = {
  /** Puts the panel where it belongs at once: what is not shown cannot take the focus. */
  dock: () => void;
  /** From now on a press on the page chooses. Gives what ends it. */
  pick: (events: Omit<GuidePick, 'onPoint'>) => () => void;
  letGo: () => void;
};

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const isControl = (el: EventTarget | null): el is Control =>
  el instanceof HTMLInputElement ||
  el instanceof HTMLSelectElement ||
  el instanceof HTMLTextAreaElement;

export function holdEditor({ home, panel, ring }: EditorParts, events: EditorEvents): EditorHold {
  const before = document.activeElement;
  let pointed: Element | undefined;
  let isPicking = false;
  let frame = 0;
  let found: string | undefined;
  const target = (): Element | undefined => {
    if (isPicking) return pointed?.isConnected === true ? pointed : undefined;
    const selector = events.target();
    return selector === undefined ? undefined : findTarget(selector);
  };
  // Not by what the step is about: the panel has to be in the dialog that is on top
  const layer = holdLayer(home, [ring, panel], () => undefined);
  const look = (): void => {
    frame = requestAnimationFrame(look);
    if (!home.isConnected) return;
    layer.dock();
    const el = target();
    ringAt(ring, el?.getBoundingClientRect());
    const name = isPicking || el === undefined ? undefined : nameOfPicked(el);
    if (isPicking || name === found) return;
    found = name;
    events.onFound(name);
  };
  const until = new AbortController();
  const { signal } = until;
  panel.addEventListener(
    'click',
    (e) => {
      const button =
        e.target instanceof Element ? e.target.closest<HTMLElement>('[data-guide-does]') : null;
      if (button === null || button.getAttribute('aria-disabled') === 'true') return;
      events.onDo(button.dataset['guideDoes'] ?? '');
    },
    { signal },
  );
  panel.addEventListener(
    'input',
    (e) => {
      if (isControl(e.target)) events.onField(e.target.name, e.target.value);
    },
    { signal },
  );
  panel.addEventListener(
    'keydown',
    (e) => {
      const isSending = e.key === 'Enter' && e.target instanceof HTMLInputElement;
      // The panel may be in a dialog of the app: neither may close it or send its form
      if (e.key === 'Escape' || (isSending && !e.isComposing)) e.preventDefault();
    },
    { signal },
  );
  look();
  return {
    dock: layer.dock,
    pick: (picked) => {
      isPicking = true;
      pointed = undefined;
      const stop = holdPick(panel, {
        ...picked,
        onPoint: (el) => {
          pointed = el;
        },
      });
      return () => {
        stop();
        isPicking = false;
      };
    },
    letGo: () => {
      const at = document.activeElement;
      const isLost = at === document.body || panel.contains(at);
      cancelAnimationFrame(frame);
      until.abort();
      layer.letGo();
      // Out of a dialog that it may be in, so that it goes with the rest
      home.append(ring, panel);
      if (isLost && before instanceof HTMLElement) before.focus();
    },
  };
}

/** Writes the step into the fields. One that says it already is left alone: somebody is typing in it. */
export function fillIn(panel: HTMLElement, values: Record<string, string | undefined>): void {
  for (const field of panel.querySelectorAll('input, select, textarea')) {
    if (!isControl(field)) continue;
    const value = values[field.name] ?? '';
    if (field.value !== value) field.value = value;
  }
}
