/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { FileViewer } from '#soroe-ui';

import { CodeViewer } from './codeViewer';
import { DiffViewer } from './diffViewer';
import { CODE_ENDINGS } from './languages';

const DIFF = /\.(?:diff|patch)$/iu;

/**
 * Opens files with code and plain text in a `FilePreview` or a `FileContent` of `@soroe/ui`, and a
 * `.diff` or a `.patch` as the changes it holds.
 */
export const codeFiles: FileViewer = {
  endings: CODE_ENDINGS,
  read: 'text',
  view: (text, { name }) =>
    DIFF.test(name) ? (
      <DiffViewer patch={text} name={name} fill />
    ) : (
      <CodeViewer text={text} name={name} fill />
    ),
};
