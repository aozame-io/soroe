import { cx, drawing, h } from '#ui';
/** The bar of drawing tools above the canvas. Its buttons stay the same elements, and keep the focus. */
import {
  arrowUpRight,
  circle,
  close,
  eraser,
  laserPointer,
  line,
  pencil,
  pointer,
  redo,
  square,
  trash,
  type as letter,
  undo,
} from '#ui/drawings';
import { trash as solidTrash } from '#ui/drawingsSolid';
import type { Act, Can, Pen, Tool } from '#ui/pen';

import { t } from '../../client/i18n';
import type { MessageKey } from '../../client/locales/ja';
import { toolButton, toolSeparator } from '../../manager';
import { COLORS, WIDTHS } from './shared';

import s from './bar.module.css';

const TOOLS: readonly [Tool, MessageKey, string][] = [
  ['none', 'Use the page', pointer],
  ['laser', 'Laser pointer', laserPointer],
  ['pen', 'Pen', pencil],
  ['line', 'Line', line],
  ['arrow', 'Arrow', arrowUpRight],
  ['rectangle', 'Rectangle', square],
  ['ellipse', 'Ellipse', circle],
  ['text', 'Text', letter],
  ['eraser', 'Eraser', eraser],
];

const ACTS: readonly [Act, MessageKey, string, filled?: string][] = [
  ['undo', 'Undo', undo],
  ['redo', 'Redo', redo],
  ['clear', 'Erase everything', trash, solidTrash],
];

type Options = { take: (pen: Partial<Pen>) => void; act: (act: Act) => void; close: () => void };

export type Bar = { el: HTMLElement; update: (pen: Pen, can: Can) => void };

const group = (label: string, ...children: Node[]): HTMLElement =>
  h('div', { class: s['group'], role: 'group', 'aria-label': label }, ...children);

/** A button that does something, and is not on or off. */
function actButton(
  d: readonly [line: string, filled?: string],
  label: string,
  onClick: () => void,
): HTMLButtonElement {
  return toolButton({ icon: drawing(...d), label, onClick });
}

/** A button that shows a color or a width instead of an icon. */
function sampleButton(
  label: string,
  sample: HTMLElement,
  onClick: () => void,
  pressed?: boolean,
): HTMLButtonElement {
  const el = toolButton({ icon: drawing(''), label, onClick, pressed });
  el.replaceChildren(sample);
  return el;
}

export function createBar({ take, act, close: onClose }: Options): Bar {
  const tools = TOOLS.map(([tool, name, d]) => ({
    tool,
    el: toolButton({
      icon: drawing(d),
      label: t(name),
      onClick: () => take({ tool }),
      pressed: false,
    }),
  }));
  const colors = COLORS.map(([name, color]) => ({
    color,
    el: sampleButton(
      t(name),
      h('span', { class: s['color'], style: `background: ${color}` }),
      () => take({ color }),
      false,
    ),
  }));
  const widths = WIDTHS.map(([name, width]) => ({
    width,
    el: sampleButton(
      t(name),
      h('span', { class: s['width'], style: `height: ${width}px` }),
      () => take({ width }),
      false,
    ),
  }));
  const acts = ACTS.map(([what, name, ...d]) => ({
    what,
    el: actButton(d, t(name), () => act(what)),
  }));

  // In a narrow canvas the colors and widths open below this button
  const current = h('span', { class: s['color'] });
  const more = sampleButton(t('Color and thickness'), current, () => {
    const open = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', String(open));
    el.toggleAttribute('data-open', open);
  });
  more.setAttribute('aria-expanded', 'false');

  const el = h(
    'div',
    { class: s['bar'], role: 'group', 'aria-label': t('Drawing tools') },
    group(t('Tools'), ...tools.map((x) => x.el)),
    h('div', { class: s['more'] }, more),
    h(
      'div',
      { class: cx(s['group'], s['style']) },
      toolSeparator(),
      group(t('Color'), ...colors.map((x) => x.el)),
      toolSeparator(),
      group(t('Thickness'), ...widths.map((x) => x.el)),
      toolSeparator(),
    ),
    group(t('Drawing'), ...acts.map((x) => x.el), actButton([close], t('Close'), onClose)),
  );
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    // Not the shortcut that leaves full screen
    e.preventDefault();
    e.stopPropagation();
    onClose();
  });
  return {
    el,
    update(pen, can) {
      tools.forEach(({ tool, el: button }) => {
        button.setAttribute('aria-pressed', String(tool === pen.tool));
      });
      colors.forEach(({ color, el: button }) => {
        button.setAttribute('aria-pressed', String(color === pen.color));
      });
      widths.forEach(({ width, el: button }) => {
        button.setAttribute('aria-pressed', String(width === pen.width));
      });
      // `disabled` would take the focus away from the button that was just pressed
      acts.forEach(({ what, el: button }) => {
        button.setAttribute('aria-disabled', String(!can[what]));
      });
      current.style.background = pen.color;
    },
  };
}
