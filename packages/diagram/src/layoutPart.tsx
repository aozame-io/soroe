/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ToolButton } from '#soroe-ui';

import type { Commands } from './editor/commands';
import { LAYOUTS, type LayoutName } from './editor/layouts';
import type { DiagramWords } from './words';

import s from './panel.module.css';

/** The middles of the small boxes in each drawing, and the lines between them. */
const DRAWINGS: Readonly<
  Record<LayoutName, { boxes: readonly [number, number][]; lines: string }>
> = {
  down: {
    boxes: [
      [8, 3],
      [3.5, 13],
      [12.5, 13],
    ],
    lines: 'M8 4v4M3.5 12V8h9v4',
  },
  right: {
    boxes: [
      [3, 8],
      [13, 3.5],
      [13, 12.5],
    ],
    lines: 'M4 8h4M12 3.5H8v9h4',
  },
  radial: {
    boxes: [
      [8, 8],
      [8, 2.5],
      [2.8, 12],
      [13.2, 12],
    ],
    lines: 'M8 8V3M8 8l-5 4M8 8l5 4',
  },
  circle: {
    boxes: [
      [8, 2.5],
      [13.5, 8],
      [8, 13.5],
      [2.5, 8],
    ],
    lines: 'M8 2.5A5.5 5.5 0 0 1 8 13.5A5.5 5.5 0 0 1 8 2.5',
  },
  organic: {
    boxes: [
      [3, 4],
      [6.5, 9],
      [13, 6],
      [10.5, 13],
    ],
    lines: 'M3 4l3.5 5L13 6M6.5 9l4 4',
  },
  apart: {
    boxes: [
      [5.5, 5.5],
      [10.5, 10.5],
    ],
    lines: 'M3 5.5V3h2.5M13 10.5V13h-2.5',
  },
};

function LayoutIcon({ name }: { name: LayoutName }) {
  const { boxes, lines } = DRAWINGS[name];
  return (
    <svg width="1em" height="1em" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d={lines} fill="none" stroke="currentColor" />
      {boxes.map(([x, y]) => (
        <rect
          key={`${String(x)} ${String(y)}`}
          x={x - 2}
          y={y - 1.5}
          width={4}
          height={3}
          rx={0.5}
        />
      ))}
    </svg>
  );
}

/** Finds places for the chosen shapes by the lines between them; with none chosen, for the whole layer. */
export function LayoutPart({ commands, words }: { commands: Commands; words: DiagramWords }) {
  if (commands.inLayout() < 2) return null;
  return (
    <section className={s['part']} aria-label={words.layout}>
      <h3 className={s['title']}>{words.layout}</h3>
      <div className={s['tools']}>
        {LAYOUTS.map((name) => (
          <ToolButton
            key={name}
            icon={<LayoutIcon name={name} />}
            label={words.layouts[name]}
            onClick={() => commands.layOut(name)}
          />
        ))}
      </div>
    </section>
  );
}
