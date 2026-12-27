/** The part of the Design panel that lays an image over the story: a switch, and its settings. */
import { h } from '#ui';
import f from '#ui/styles/field';

import { t } from '../../client/i18n';
import { store } from '../../client/manager/store';
import type { Overlay } from './shared';

import s from './design.module.css';

/** The size designs are exported at is a habit of the team, so the last choice stays. */
const SCALE_KEY = 'designScale';
const SCALES = [1, 2, 3, 4];

const savedScale = (): number => SCALES.find((n) => n === store.get(SCALE_KEY)) ?? 1;

/** What is laid over the story now. One design at a time. */
let current: { overlay: Overlay; off: () => void } | undefined;

export const currentOverlay = (): Overlay | undefined => current?.overlay;

/** Forgets the design that lies over the story. The caller tells the preview. */
export function endOverlay(): void {
  const ending = current;
  current = undefined;
  ending?.off();
}

function numberField(label: string, onChange: (value: number) => void): HTMLElement {
  const input = h('input', { type: 'number', value: '0', step: '1' });
  input.addEventListener('input', () => {
    onChange(Number.isNaN(input.valueAsNumber) ? 0 : input.valueAsNumber);
  });
  return h('label', null, label, input);
}

/** `src` gives the address of the image; `send` gets each change, and nothing when it is turned off. */
export function overlayControls(
  src: () => string,
  send: (overlay: Overlay | undefined) => void,
): HTMLElement {
  const settings = { scale: savedScale(), opacity: 0.5, difference: false, x: 0, y: 0 };
  const update = (change: Partial<typeof settings>): void => {
    Object.assign(settings, change);
    if (current === undefined) return;
    // The difference is exact only with the whole image
    const opacity = settings.difference ? 1 : settings.opacity;
    current.overlay = { ...settings, opacity, src: src() };
    send(current.overlay);
  };

  const opacity = h('input', { type: 'range', min: '0', max: '100', value: '50' });
  opacity.addEventListener('input', () => update({ opacity: opacity.valueAsNumber / 100 }));
  const difference = h('input', { type: 'checkbox' });
  difference.addEventListener('change', () => {
    opacity.disabled = difference.checked;
    update({ difference: difference.checked });
  });
  const scale = h(
    'select',
    { class: f.input },
    SCALES.map((n) =>
      h('option', { value: String(n), selected: n === settings.scale }, `${String(n)}x`),
    ),
  );
  scale.addEventListener('change', () => {
    store.set(SCALE_KEY, Number(scale.value));
    update({ scale: Number(scale.value) });
  });
  const fields = h(
    'div',
    { class: s['settings'], hidden: true },
    h('label', null, t('Opacity'), opacity),
    h('label', null, difference, t('Difference')),
    h('label', null, t('Exported at'), scale),
    numberField('X', (x) => update({ x })),
    numberField('Y', (y) => update({ y })),
  );

  const toggle = h('input', { type: 'checkbox' });
  const off = (): void => {
    toggle.checked = false;
    fields.hidden = true;
  };
  toggle.addEventListener('change', () => {
    const on = toggle.checked;
    endOverlay();
    if (!on) {
      send(undefined);
      return;
    }
    toggle.checked = true;
    fields.hidden = false;
    current = { overlay: { ...settings, src: src() }, off };
    update({});
  });
  return h(
    'div',
    { class: s['overlay'] },
    h('label', null, toggle, t('Lay over the story')),
    fields,
  );
}
