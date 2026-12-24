/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ImageIcon, TypeIcon } from '#icons';
import { useRef } from '#jsx';

import { dragIn } from './dragIn';
import { LANE_ON_SIDE } from './editor/newShapes';
import { PICTURES } from './editor/pictures';
import type { Stage } from './editor/stage';
import { filesOf, type FieldEvent, type PressEvent } from './events';
import { ShapeIcon } from './shapeIcon';
import type { DiagramWords } from './words';

import s from './palette.module.css';

/** The shapes that are offered, the most used first. */
const SHAPES: readonly string[] = [
  'rectangle',
  'ellipse',
  'rhombus',
  'text',
  'swimlane',
  LANE_ON_SIDE,
  'cylinder',
  'document',
  'process',
  'parallelogram',
  'person',
  'cloud',
  'note',
  'callout',
  'cube',
  'card',
  'hexagon',
  'triangle',
  'trapezoid',
  'step',
  'delay',
  'manualInput',
  'offPageConnector',
  'internalStorage',
  'dataStorage',
  'tape',
  'doubleEllipse',
  'line',
];

export type PaletteProps = {
  stage: () => Stage | undefined;
  words: DiagramWords;
  /** Shapes were put on the page by a press. */
  onAdded: () => void;
  /** Files were chosen to be put on the page as pictures. */
  onPictures: (files: readonly File[]) => void;
};

/** The shapes to put on the page: a press puts one in the middle, a mouse drags one to its place. */
export function Palette({ stage, words, onAdded, onPictures }: PaletteProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className={s['palette']}>
      {SHAPES.map((shape) => {
        const name = words.shapeNames[shape] ?? shape;
        return (
          <button
            key={shape}
            type="button"
            className={s['shape']}
            title={name}
            aria-label={name}
            onPointerDown={(event: PressEvent) => dragIn(event, stage, shape)}
            onClick={() => {
              stage()?.commands.addToMiddle(shape);
              onAdded();
            }}
          >
            {shape === 'text' ? <TypeIcon /> : <ShapeIcon shape={shape} />}
          </button>
        );
      })}
      <button
        type="button"
        className={s['shape']}
        title={words.picture}
        aria-label={words.picture}
        onClick={() => fileRef.current?.click()}
      >
        <ImageIcon />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept={PICTURES}
        multiple
        hidden
        onChange={(event: FieldEvent) => onPictures(filesOf(event))}
      />
    </div>
  );
}
