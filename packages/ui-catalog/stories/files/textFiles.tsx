/** @jsxImportSource #jsx */
import type { FileViewer } from '@soroe/ui/preact';

import s from './textFiles.module.css';

/** The smallest viewer: the text as it is. */
export const textFiles: FileViewer = {
  endings: ['txt', 'md'],
  read: 'text',
  view: (text, { name }) => (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 長い文章を、キーボードでスクロールできるように
    <pre className={s['text']} role="group" aria-label={name} tabIndex={0}>
      {text}
    </pre>
  ),
};
