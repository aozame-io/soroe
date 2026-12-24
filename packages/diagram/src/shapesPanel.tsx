/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { Stage } from './editor/stage';
import type { OwnShape } from './file/library';
import { OwnShapes } from './ownShapes';
import { Palette } from './palette';
import type { DiagramWords } from './words';

export type ShapesPanelProps = {
  className: string | undefined;
  stage: Stage | undefined;
  words: DiagramWords;
  /** The name of the library that is downloaded. */
  name: string;
  own: readonly OwnShape[];
  onOwn: (shapes: readonly OwnShape[]) => void;
  /** Something was put on the page. */
  onAdded: () => void;
  /** A chosen file is not what it has to be; nothing when another one is tried. */
  onFailed: (what: 'notOpened' | undefined) => void;
};

/** What can be put on the page: the shapes of the editor, pictures, and the reader's own. */
export function ShapesPanel(props: ShapesPanelProps) {
  const { className, stage, words, name, own, onOwn, onAdded, onFailed } = props;
  return (
    <aside className={className} aria-label={words.shapes}>
      <Palette
        stage={() => stage}
        words={words}
        onAdded={onAdded}
        onPictures={(files) => {
          onFailed(undefined);
          stage?.addPictures(files);
          onAdded();
        }}
      />
      <OwnShapes
        shapes={own}
        onChange={onOwn}
        stage={() => stage}
        words={words}
        name={name}
        onAdded={onAdded}
        onFailed={() => onFailed('notOpened')}
      />
    </aside>
  );
}
