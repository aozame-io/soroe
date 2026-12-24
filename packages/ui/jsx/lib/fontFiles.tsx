/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { FileViewer } from './fileReading';
import { FontViewer } from './fontViewer';

import s from './fontViewer.module.css';

/** Opens fonts in a `FilePreview`: `<FilePreview viewers={[fontFiles]} …>`. */
export const fontFiles: FileViewer = {
  endings: ['ttf', 'otf', 'woff', 'woff2'],
  read: 'bytes',
  // A font with all of Chinese is larger than most files
  maxBytes: 50_000_000,
  view: (bytes, file) => <FontViewer src={bytes} label={file.name} className={s['fills']} />,
};
