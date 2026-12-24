/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { TypeIcon } from '#icons';

import { LANE_ON_SIDE } from './editor/newShapes';
import type { Stage } from './editor/stage';
import type { PressEvent } from './events';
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
  /** A shape was put on the page by a press. */
  onAdded: (shape: string) => void;
};

/** The shapes to put on the page: a press puts one in the middle, a mouse drags one to its place. */
export function Palette({ stage, words, onAdded }: PaletteProps) {
  const press = (event: PressEvent, shape: string): void => {
    // A finger scrolls the list
    if (event.button !== 0 || event.pointerType === 'touch') return;
    const { clientX, clientY } = event;
    const stop = new AbortController();
    const { signal } = stop;
    let isDragging = false;
    const end = (at: PointerEvent, drops: boolean): void => {
      stop.abort();
      if (isDragging) stage()?.place(shape, drops ? at : NOWHERE, drops);
    };
    document.addEventListener(
      'pointermove',
      (at) => {
        isDragging ||= Math.hypot(at.clientX - clientX, at.clientY - clientY) > 4;
        if (isDragging) stage()?.place(shape, at, false);
      },
      { signal },
    );
    document.addEventListener('pointerup', (at) => end(at, true), { signal });
    document.addEventListener('pointercancel', (at) => end(at, false), { signal });
  };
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
            onPointerDown={(event: PressEvent) => press(event, shape)}
            onClick={() => {
              stage()?.commands.addToMiddle(shape);
              onAdded(shape);
            }}
          >
            {shape === 'text' ? <TypeIcon /> : <ShapeIcon shape={shape} />}
          </button>
        );
      })}
    </div>
  );
}
/** Beside every drawing: takes the shape that was dragged away again. */
const NOWHERE = { clientX: -1e6, clientY: -1e6 };
