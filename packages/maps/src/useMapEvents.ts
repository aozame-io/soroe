/** What the pointer and the keyboard do on the map, listened for on its elements. */
import { useEffect, useRef } from '#jsx';

import { isArrow, neighborOf, typedOf, type Place } from './keys';
import type { TipAt } from './parts';

export type MapEvents = {
  places: readonly Place[];
  names: readonly { id: string; name: string }[];
  current: string | null;
  /** A shape is pointed at (with where on the map, as parts of its size), or none is. */
  onPoint: (at: TipAt | null) => void;
  /** A shape has the focus of the keyboard, or none has. */
  onFocus: (id: string | null) => void;
  /** A shape is clicked, or Enter or Space is pressed on it. */
  onChoose: (id: string) => void;
  /** Escape: what shows on hover or focus goes away without moving the pointer (WCAG 1.4.13). */
  onQuiet: (id: string) => void;
  onZoom: ((how: 'in' | 'out' | 'all') => void) | undefined;
};

const idOf = (target: EventTarget | null): string | null =>
  target instanceof Element
    ? (target.closest<HTMLElement | SVGElement>('[data-id]')?.dataset['id'] ?? null)
    : null;

const ZOOM_KEYS: Record<string, 'in' | 'out' | 'all'> = {
  '+': 'in',
  '=': 'in',
  '-': 'out',
  '0': 'all',
};

/** Whether the focus is there because of the keyboard. Where the browser cannot say, it is. */
function isFromKeyboard(target: Element): boolean {
  try {
    return target.matches(':focus-visible');
  } catch {
    return true;
  }
}

/**
 * Listens on the figure of the map. The listeners are put on once and read what is current from a
 * ref, so they are the same for React, Preact and hono/jsx, whose own events differ.
 */
export function useMapEvents(figureRef: { current: HTMLElement | null }, events: MapEvents): void {
  const eventsRef = useRef(events);
  useEffect(() => {
    eventsRef.current = events;
  });
  useEffect(() => {
    const figure = figureRef.current;
    if (figure === null) return undefined;
    let typed = '';
    let typedAt = 0;
    const focus = (id: string): void => {
      figure.querySelectorAll<SVGElement>('[role][data-id]').forEach((shape) => {
        if (shape.dataset['id'] === id) shape.focus();
      });
    };
    const move = (event: PointerEvent): void => {
      const id = event.pointerType === 'touch' ? null : idOf(event.target);
      const plot = figure.querySelector('svg[data-plot]')?.getBoundingClientRect();
      eventsRef.current.onPoint(
        id === null || plot === undefined
          ? null
          : {
              id,
              x: (event.clientX - plot.left) / Math.max(1, plot.width),
              y: (event.clientY - plot.top) / Math.max(1, plot.height),
            },
      );
    };
    const leave = (): void => eventsRef.current.onPoint(null);
    const click = (event: MouseEvent): void => {
      const tool =
        event.target instanceof Element ? event.target.closest<HTMLElement>('[data-zoom]') : null;
      const how = tool?.dataset['zoom'];
      const id = idOf(event.target);
      if (how === 'in' || how === 'out' || how === 'all') eventsRef.current.onZoom?.(how);
      else if (id !== null) eventsRef.current.onChoose(id);
    };
    const key = (event: KeyboardEvent): void => {
      const { places, names, current, onChoose, onZoom } = eventsRef.current;
      const id = idOf(event.target);
      const zoom = ZOOM_KEYS[event.key];
      if (id === null || event.ctrlKey || event.metaKey || event.altKey) return;
      if (zoom !== undefined && onZoom !== undefined) {
        event.preventDefault();
        onZoom(zoom);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onChoose(id);
      } else if (isArrow(event.key)) {
        event.preventDefault();
        const next = neighborOf(places, id, event.key);
        if (next !== null) focus(next);
      } else if (event.key.length === 1) {
        // Letters typed one after the other are the start of a name
        typed = event.timeStamp - typedAt < 600 ? typed + event.key : event.key;
        typedAt = event.timeStamp;
        const next = typedOf(names, typed.length === 1 ? (current ?? id) : null, typed);
        if (next !== null) focus(next);
      }
    };
    const focusIn = (event: FocusEvent): void => {
      const id = idOf(event.target);
      if (id !== null && event.target instanceof Element && isFromKeyboard(event.target))
        eventsRef.current.onFocus(id);
    };
    const focusOut = (): void => eventsRef.current.onFocus(null);
    // Wherever the focus is: the pointer may be on the map while the keyboard is elsewhere
    const escape = (event: KeyboardEvent): void => {
      // The tip that is drawn says which country it is for
      const id = figure.querySelector<HTMLElement>('[data-tip]')?.dataset['tip'];
      if (event.key === 'Escape' && id !== undefined) eventsRef.current.onQuiet(id);
    };
    document.addEventListener('keydown', escape);
    figure.addEventListener('pointermove', move);
    figure.addEventListener('pointerleave', leave);
    figure.addEventListener('click', click);
    figure.addEventListener('keydown', key);
    figure.addEventListener('focusin', focusIn);
    figure.addEventListener('focusout', focusOut);
    return () => {
      document.removeEventListener('keydown', escape);
      figure.removeEventListener('pointermove', move);
      figure.removeEventListener('pointerleave', leave);
      figure.removeEventListener('click', click);
      figure.removeEventListener('keydown', key);
      figure.removeEventListener('focusin', focusIn);
      figure.removeEventListener('focusout', focusOut);
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- the ref is the same object every time
  }, []);
}
