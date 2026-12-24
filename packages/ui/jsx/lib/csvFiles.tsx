/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CsvViewer } from './csvViewer';
import type { FileViewer } from './fileReading';

import s from './textViewer.module.css';

/** Opens CSV and TSV files in `FilePreview` and `FileContent`. */
export const csvFiles: FileViewer = {
  endings: ['csv', 'tsv'],
  read: 'text',
  view: (text, { name }) => (
    <CsvViewer
      text={text}
      label={name}
      // The name says it: commas in the texts of a TSV must not count
      separator={/\.tsv$/iu.test(name) ? '\t' : undefined}
      className={s['is-whole']}
    />
  ),
};
