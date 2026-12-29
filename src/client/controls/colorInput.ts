/** The control of a color arg: the browser's picker, a field for any CSS color and the preset colors. */
import { colorField, setColor, toggleClass } from '#ui';

import { t, uiLang } from '../i18n';
import { text, type Input } from './pickers';

import s from './controls.module.css';

/**
 * Text that is no CSS color, such as `inherit` or `primary`, a name of the design. Najimu's field marks it as
 * wrong and puts the color from before back. The arg of a component may be such a name, so it goes in too,
 * as in Storybook, once it is typed to the end.
 */
function takeOtherText(row: HTMLElement, set: Input['set']): void {
  row.addEventListener('change', ({ target }) => {
    if (!(target instanceof HTMLInputElement) || target.getAttribute('aria-invalid') !== 'true')
      return;
    const typed = target.value;
    setColor(row, typed);
    set(typed);
  });
}

/** Najimu's field, which gives a color as it is written: a name, `var(--brand)`, `#f00`, or nothing. */
export function colorInput({ id, name, value, config, set }: Input): HTMLElement {
  const row = colorField({
    id,
    label: name,
    pickerLabel: t('Color picker for {name}', { name }),
    swatchesLabel: t('Preset colors for {name}', { name }),
    swatches: (config.presetColors ?? []).map((preset) => {
      const { color, title = color } = typeof preset === 'string' ? { color: preset } : preset;
      return { value: color, title };
    }),
    format: 'css',
    value: text(value),
    placeholder: '#rrggbb',
    onChange: set,
  });
  toggleClass(row, s['color'], true);
  const { lang } = uiLang();
  row.querySelectorAll<HTMLElement>('[type="color"], [role="radiogroup"]').forEach((part) => {
    if (lang !== undefined) part.lang = lang;
  });
  takeOtherText(row, set);
  return row;
}
