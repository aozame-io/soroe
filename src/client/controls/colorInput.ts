/** The control of a color arg: a field for any CSS color, the browser's picker and the preset colors. */
import { colorSwatches, cx, h, textField, valueOf } from '#ui';

import { t, uiLang } from '../i18n';
import { text, type Input } from './pickers';

import s from './controls.module.css';

/** What the browser's picker can show. */
const HEX = /^#[0-9a-f]{6}$/iu;

/** The colors of `presetColors`, to take with one press. The story gets one as it is written there. */
function presetSwatches({ name, config, set }: Input, value: string): HTMLElement | null {
  const presets = (config.presetColors ?? []).map((preset) =>
    typeof preset === 'string' ? { color: preset, title: preset } : preset,
  );
  if (presets.length === 0) return null;
  const row = colorSwatches({
    label: t('Preset colors for {name}', { name }),
    value,
    swatches: presets.map(({ color, title = color }) => ({ value: color, title })),
    // Najimu tells `#f00` as `#ff0000`; the chosen one is marked before it tells
    onChange: (code) => {
      const chosen = [...row.children].findIndex(
        (el) => el.getAttribute('aria-checked') === 'true',
      );
      set(presets[chosen]?.color ?? code);
    },
  });
  return row;
}

/**
 * A color as any CSS text. Not Najimu's `colorField`: it takes no `tomato`, `transparent`, `var(--brand)`
 * or `color-mix()`, cannot be emptied, and writes `rgb()` and `hsl()` as hex.
 */
export function colorInput(input: Input): HTMLElement {
  const { id, name, value, set } = input;
  const hex = typeof value === 'string' && HEX.test(value) ? value : '#000000';
  let swatches = presetSwatches(input, text(value));
  // While the focus is in a field, the table is not drawn again: the mark follows here
  const change = (next: string): void => {
    const drawn = presetSwatches(input, next);
    if (drawn !== null) swatches?.replaceWith(drawn);
    swatches = drawn;
    set(next);
  };
  const field = textField({
    id,
    'aria-label': name,
    value: text(value),
    placeholder: '#rrggbb',
    onChange: (e) => change(valueOf(e)),
  });
  const picker = h('input', {
    type: 'color',
    'aria-label': t('Color picker for {name}', { name }),
    ...uiLang(),
    value: hex,
    onInput: (e) => {
      field.value = valueOf(e);
      change(field.value);
    },
  });
  return h('div', { class: cx(s['row'], s['color']) }, picker, field, swatches);
}
