/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { FileViewer } from './fileReading';
import { JsonViewer } from './jsonViewer';

import s from './textViewer.module.css';

/** Opens JSON files, also those with a value on each line, in `FilePreview` and `FileContent`. */
export const jsonFiles: FileViewer = {
  endings: ['json', 'jsonl', 'ndjson', 'geojson', 'webmanifest'],
  read: 'text',
  view: (text, { name }) => <JsonViewer text={text} label={name} className={s['is-whole']} />,
};
