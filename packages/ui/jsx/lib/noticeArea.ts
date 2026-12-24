import type { ComponentProps } from '#jsx';

import s from './notice.module.css';

/** What makes a `<div>` a `NoticeArea`, for `Toasts`, which needs the element itself. */
export const AREA = {
  className: s['notices'],
  role: 'status',
} as const satisfies ComponentProps<'div'>;
