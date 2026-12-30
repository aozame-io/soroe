/**
 * An arg without a value, as in Storybook: a "Set boolean" button instead of a switch that looks
 * turned off, so that `undefined` and `false` (or `0`, `''`, `{}`) can be told apart. Pressing it gives the
 * arg its first value and puts the real input in its place.
 */
import { button } from '#ui';

import type { ArgType } from '../../shared/types';
import { t, uiLang } from '../common/i18n';
import type { Input } from './pickers';

const isArray = (type: ArgType['type']): boolean =>
  (typeof type === 'string' ? type : type?.name) === 'array';

/** The button's words and the first value, for the controls that have such a button. */
function seedOf(kind: string, type: ArgType['type']): [string, unknown] | undefined {
  if (kind === 'boolean') return [t('Set boolean'), false];
  if (kind === 'number') return [t('Set number'), 0];
  if (kind === 'text') return [t('Set string'), ''];
  if (kind !== 'object') return undefined;
  return isArray(type) ? [t('Set array'), []] : [t('Set object'), {}];
}

/** The button for `input` when its value is `undefined` and its control has one, else nothing. */
export function unsetButton(
  input: Input,
  type: ArgType['type'],
  build: (input: Input) => HTMLElement,
): HTMLElement | undefined {
  const seed = input.value === undefined ? seedOf(input.config.type, type) : undefined;
  if (seed === undefined) return undefined;
  const [words, value] = seed;
  const setter = button(
    {
      id: `set-${input.id}`,
      'aria-label': `${words}: ${input.name}`,
      ...uiLang(),
      onClick: () => {
        const real = build({ ...input, value });
        setter.replaceWith(real);
        real.querySelector<HTMLElement>('input,textarea,button')?.focus();
        input.set(value);
      },
    },
    words,
  );
  return setter;
}
