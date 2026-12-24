/** The keys of a row of buttons (the toolbar pattern of the ARIA practices). */
import type { FieldKeyEvent } from './field';

const MOVES: Partial<Record<string, 'next' | 'previous' | 'first' | 'last'>> = {
  ArrowRight: 'next',
  ArrowLeft: 'previous',
  Home: 'first',
  End: 'last',
};

/** In the row of buttons: the arrows, Home and End go to another button. Tab leaves the row. */
export function onBarKey(e: FieldKeyEvent): void {
  const move = e.altKey || e.ctrlKey || e.metaKey ? undefined : MOVES[e.key];
  if (move === undefined || !(e.currentTarget instanceof HTMLElement)) return;
  const row = e.currentTarget;
  const buttons = [...row.querySelectorAll<HTMLElement>('button:not(:disabled)')];
  const active = row.ownerDocument.activeElement;
  const at = active instanceof HTMLElement ? buttons.indexOf(active) : -1;
  const isBack = (move === 'previous') !== (getComputedStyle(row).direction === 'rtl');
  const step = move === 'next' || move === 'previous' ? (isBack ? -1 : 1) : 0;
  const next =
    step === 0
      ? buttons.at(move === 'first' ? 0 : -1)
      : buttons.at((at + step + buttons.length) % buttons.length);
  if (next === undefined) return;
  e.preventDefault();
  next.focus();
}
