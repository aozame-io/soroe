/** The small parts of the panel. */
import { h } from '@soroe/soroe/manager';
import { button as drawButton } from '@soroe/soroe/ui';

import { DRAG_TYPE, type Drag } from './shared';

import s from './panel.module.css';

export type ButtonProps = { onClick: () => void; disabled?: boolean; class?: string | undefined };

/** `aria-disabled`, not `disabled`: the button keeps the focus when it has nothing to do any more. */
export function button(text: string, { onClick, disabled = false, class: name }: ButtonProps) {
  return drawButton(
    {
      class: `${s['button'] ?? ''} ${name ?? ''}`,
      'aria-disabled': disabled ? 'true' : undefined,
      onClick: () => {
        if (!disabled) onClick();
      },
    },
    text,
  );
}

/** A part of the panel with a heading; the panel sets its name. */
export function section(...content: Node[]): HTMLElement {
  return h('section', { class: s['section'] }, h('h3', null), content);
}

/**
 * Draws again what is in `el`, and gives the focus back to the control that had it. Where that one is
 * gone (its part was deleted), the selected one gets it, so that the keys still reach the panel.
 */
export function redraw(el: HTMLElement, content: (Node | null)[]): void {
  const had = el.contains(document.activeElement) ? document.activeElement : null;
  const at = had instanceof HTMLElement ? had.dataset['at'] : undefined;
  el.replaceChildren(...content.filter((node) => node !== null));
  if (had === null) return;
  const same = at === undefined ? null : el.querySelector(`[data-at="${CSS.escape(at)}"]`);
  const next = same ?? el.querySelector('[aria-current="true"]');
  if (next instanceof HTMLElement) next.focus();
}

export const dragged =
  (drag: Drag) =>
  (event: Event): void => {
    if (event instanceof DragEvent) event.dataTransfer?.setData(DRAG_TYPE, JSON.stringify(drag));
  };
