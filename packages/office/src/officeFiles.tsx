/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { FileViewer } from '#soroe-ui';

import { DocxViewer } from './docxViewer';
import { XlsxViewer } from './xlsxViewer';

import s from './office.module.css';

const LARGEST = 50_000_000;

/** For the `viewers` of `FilePreview` and `FileContent`: opens Excel files in an `XlsxViewer`. */
export const xlsxFiles: FileViewer = {
  endings: ['xlsx', 'xlsm', 'xltx', 'xltm'],
  read: 'bytes',
  maxBytes: LARGEST,
  view: (bytes, { name }) => <XlsxViewer src={bytes} label={name} className={s['is-filling']} />,
};

/** For the `viewers` of `FilePreview` and `FileContent`: opens Word files in a `DocxViewer`. */
export const docxFiles: FileViewer = {
  endings: ['docx', 'docm', 'dotx', 'dotm'],
  read: 'bytes',
  maxBytes: LARGEST,
  view: (bytes, { name }) => <DocxViewer src={bytes} label={name} className={s['is-filling']} />,
};
