/** What an app gives the editor. */
import type { Formulas } from './draw/formulas';
import type { OwnShape } from './file/library';
import type { Diagram } from './model';
import type { DiagramOwnWords } from './words';

export type DiagramEditorProps = {
  /** What the drawing is, in a few words: the name of the editor for screen readers. */
  label: string;
  /** The drawing, as `readDiagram` or `newDiagram` gives it. Another one than the editor passed to `onChange` last is opened anew, without a way back to the one before. */
  diagram?: Diagram;
  /** The drawing to begin with, when the editor keeps it itself. */
  defaultDiagram?: Diagram;
  /** An edit was made: once for each step that can be undone, not while something is dragged. */
  onChange?: (diagram: Diagram) => void;
  /** Ctrl+S or ⌘S on the drawing, and “Save” in the menu. Left out, there is no such item, and the key is the browser's. */
  onSave?: (diagram: Diagram) => void;
  /** “Open” in the menu, when the app has a way of its own to choose a file. Left out, a file from the device is opened. */
  onOpen?: () => void;
  /** The shapes of the reader's own below the list of shapes, when the app keeps them. */
  ownShapes?: readonly OwnShape[];
  /** The reader's own shapes to begin with, when the editor keeps them itself. */
  defaultOwnShapes?: readonly OwnShape[];
  /** A shape was kept, or taken out of them. */
  onOwnShapesChange?: (shapes: readonly OwnShape[]) => void;
  /** Templates of the app, before ours in the window that the File menu opens. `drawing` is the text of a `.drawio` file. */
  templates?: readonly OwnShape[];
  /** What draws the formulas in the texts: `mathjax` from `@soroe/diagram/math`. It is loaded with the first page that has formulas. Left out, they stay as they are written. */
  formulas?: () => Promise<Formulas>;
  /** The name of the files that are downloaded, without the end such as `.drawio`. */
  name?: string;
  /** To look at: it can be moved, zoomed and downloaded, not changed. */
  readOnly?: boolean;
  /** What the drawing is on in the dark theme: `theme` for dark paper and colors that suit it, `white` for white paper and the colors of the file. */
  paper?: 'theme' | 'white';
  /** A locale for the words, such as `ja`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** Words of your own in place of ours: `{ save: 'Publish' }`. */
  words?: DiagramOwnWords;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};
