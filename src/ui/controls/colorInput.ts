/** The control of a color arg: the browser's picker, a field for any CSS color and the preset colors. */
import { colorField } from '#ui';

import { t, uiLang } from '../common/i18n';
import { text, type Input } from './pickers';

/**
 * Najimu's field, which gives what is written: a name, `var(--brand)`, `#f00`, or nothing. As `text` it also gives
 * what is no CSS color, such as `inherit` or `primary`, a name of the design: args may be such names.
 */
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
    format: 'text',
    value: text(value),
    placeholder: '#rrggbb',
    onChange: set,
  });
  const { lang } = uiLang();
  row.querySelectorAll<HTMLElement>('[type="color"], [role="radiogroup"]').forEach((part) => {
    if (lang !== undefined) part.lang = lang;
  });
  return row;
}
