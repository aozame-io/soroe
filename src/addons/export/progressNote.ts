/** A box at the bottom of the window with a bar, for what the reader asked for and has to wait for. */
import { button, cx, h } from '#ui';

import { t } from '../../client/i18n';

import s from './progressNote.module.css';

export type Progress = {
  done: number;
  of: number;
  /** The same in words, under the bar: `12 of 64 files`. */
  text: string;
};

export type ProgressNote = { update: (progress: Progress) => void; close: () => void };

/**
 * Opens the box. `label` says what is going on, and is read out once. The bar only moves until
 * `update` says how far it is. With `onCancel` there is a button to stop; the caller closes the box,
 * also then.
 */
export function progressNote(label: string, onCancel?: () => void): ProgressNote {
  const fill = h('span');
  const bar = h(
    'div',
    { class: cx(s['track'], s['is-unknown']), role: 'progressbar', 'aria-label': label },
    fill,
  );
  const amount = h('span', { class: s['amount'], 'aria-hidden': 'true', hidden: true });
  const box = h(
    'div',
    { class: s['note'] },
    h(
      'div',
      { class: s['head'] },
      h('span', { role: 'status' }, label),
      onCancel === undefined ? null : button({ onClick: onCancel }, t('Cancel')),
    ),
    bar,
    amount,
  );
  document.body.append(box);
  return {
    update: ({ done, of, text }) => {
      bar.className = s['track'] ?? '';
      fill.style.width = `${String(of > 0 ? Math.min(100, (done / of) * 100) : 0)}%`;
      bar.setAttribute('aria-valuemin', '0');
      bar.setAttribute('aria-valuemax', String(of));
      bar.setAttribute('aria-valuenow', String(done));
      bar.setAttribute('aria-valuetext', text);
      amount.textContent = text;
      amount.hidden = false;
    },
    close: () => {
      box.remove();
    },
  };
}
