/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { t } from '../../common/i18n';

import s from './awaited.module.css';

/**
 * A panel of a story that is on its way. It shows after a moment: most stories come before that, and
 * the panel then goes from empty to full, without a sentence in between that is gone at once.
 */
export function Awaited() {
  return <p class={s['awaited']}>{t('Loading…')}</p>;
}
