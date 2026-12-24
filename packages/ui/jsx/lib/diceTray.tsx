/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useLayoutEffect, useRef, type ComponentProps } from '#jsx';

import { motionMs } from '../motion';
import type { DiceRoll } from './dice';
import { diceSolid, type Label, type SolidSides } from './diceSolids';
import { dieAt, piecesOf, trayFor, type Piece, type SeenDie, type Throw } from './diceThrow';
import { followPointer } from './drag';

import s from './dice.module.css';

/** Where the dots of an ordinary die are, from -1 to 1. */
const DOTS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

const TEXT: Record<SolidSides, number> = { 4: 15, 6: 0, 8: 24, 10: 20, 12: 22, 20: 15 };

function FaceLabel({ label, piece }: { label: Label; piece: Piece }) {
  const { sides, nameOf } = piece;
  const { value, x, y, turn } = label;
  if (sides === 6) {
    return (DOTS[value] ?? []).map(([dx, dy]) => (
      <circle
        key={`${String(dx)} ${String(dy)}`}
        cx={dx * 14}
        cy={dy * 14}
        r={value === 1 ? 8 : 5}
      />
    ));
  }
  const name = nameOf(value);
  const size = TEXT[sides] * (name.length > 1 && sides === 10 ? 0.85 : 1);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(1)})`}>
      <text y={size * 0.36} style={{ fontSize: `${String(size)}px` }}>
        {name}
      </text>
      {/* A line under them, as they are each other upside down */}
      {sides >= 10 && (name === '6' || name === '9') ? (
        <rect x={size * -0.3} y={size * 0.46} width={size * 0.6} height={size * 0.1} />
      ) : null}
    </g>
  );
}

/** React does not know our own properties. */
const vars = (values: Record<string, string>): ComponentProps<'g'>['style'] => values;

/** One die, as it is drawn when it lies still. `move` changes the same places on its way there. */
function Die({ piece, seen }: { piece: Piece; seen: SeenDie }) {
  return (
    <g>
      <ellipse
        className={s['shadow']}
        rx="35"
        ry="29"
        transform={seen.shadow.transform}
        style={{ opacity: seen.shadow.opacity }}
      />
      {diceSolid(piece.sides).faces.map((face, i) => {
        const { transform, display, shade } = seen.faces[i] ?? {};
        return (
          <g
            // oxlint-disable-next-line react/no-array-index-key -- the faces of a die never change places
            key={i}
            transform={transform}
            style={vars({ display: display ?? 'none', '--shade': shade ?? '0%' })}
          >
            <path className={s['edge']} d={face.outline} />
            <path className={s['face']} d={face.inner} />
            {face.labels.map((label) => (
              <FaceLabel key={label.value} label={label} piece={piece} />
            ))}
          </g>
        );
      })}
    </g>
  );
}

function move(die: Element, { faces, shadow }: SeenDie): void {
  const [under, ...sides] = die.children;
  under?.setAttribute('transform', shadow.transform);
  if (under instanceof SVGElement) under.style.opacity = shadow.opacity;
  for (const [i, side] of sides.entries()) {
    const seen = faces[i];
    if (seen === undefined || !(side instanceof SVGElement)) continue;
    side.style.display = seen.display;
    // What is on the back is not worked out until it comes round
    if (seen.display === 'none') continue;
    side.setAttribute('transform', seen.transform);
    side.style.setProperty('--shade', seen.shade);
  }
}

const LYING: Throw = { way: 0, askew: 0, time: 0 };

export type DiceTrayProps = {
  dice: DiceRoll['dice'];
  /** How they are thrown, a new list for each roll. Without it they lie there. */
  throws: readonly Throw[] | undefined;
  /** Called when they are thrown and have come to rest. */
  onRest: () => void;
  /** Lets them be thrown by hand: gets the way, in radians, or undefined for a press. */
  onThrow: ((way: number | undefined) => void) | undefined;
};

/** The table and the dice on it, for the eye only. */
export function DiceTray({ dice, throws, onRest, onThrow }: DiceTrayProps) {
  const areaRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef<SVGSVGElement | null>(null);
  const calledRef = useRef({ onRest, onThrow });
  // Before the effect that throws them, which may call it at once
  useLayoutEffect(() => {
    calledRef.current = { onRest, onThrow };
  });
  const pieces = piecesOf(dice);
  const tray = trayFor(pieces.length);
  const lie = (piece: Piece, i: number, ms: number): SeenDie =>
    dieAt(piece, tray.places[i] ?? { x: 0, y: 0 }, throws?.[i] ?? LYING, ms, tray);

  useLayoutEffect(() => {
    const [area, drawing] = [areaRef.current, drawingRef.current];
    if (throws === undefined || area === null || drawing === null) return undefined;
    // For those who asked for less motion they lie there at once
    const time = motionMs(area, 'slow') === 0 ? 0 : Math.max(...throws.map((one) => one.time));
    let frame = 0;
    let start: number | undefined;
    const step = (now: number): void => {
      start ??= now;
      const ms = time === 0 ? Infinity : now - start;
      for (const [i, piece] of pieces.entries()) {
        const die = drawing.children[i];
        if (die !== undefined) move(die, lie(piece, i, ms));
      }
      if (ms >= time) calledRef.current.onRest();
      else frame = requestAnimationFrame(step);
    };
    if (time === 0) calledRef.current.onRest();
    else {
      // The first moment is drawn before the page is painted: the result does not flash up
      for (const [i, piece] of pieces.entries()) {
        const die = drawing.children[i];
        if (die !== undefined) move(die, lie(piece, i, 0));
      }
      frame = requestAnimationFrame(step);
    }
    return () => cancelAnimationFrame(frame);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- a new throw is what starts it, and nothing else
  }, [throws]);

  const canThrow = onThrow !== undefined;
  useEffect(() => {
    const area = areaRef.current;
    if (!canThrow || area === null) return undefined;
    return followPointer(area, {
      onMove: () => undefined,
      onEnd: ({ dx, dy, cancelled }) => {
        if (cancelled) return;
        calledRef.current.onThrow?.(Math.hypot(dx, dy) < 12 ? undefined : Math.atan2(dy, dx));
      },
    });
  }, [canThrow]);

  return (
    <div ref={areaRef} className={s['tray']} data-throws={canThrow ? '' : undefined}>
      <svg
        ref={drawingRef}
        viewBox={`0 0 ${String(tray.width)} ${String(tray.height)}`}
        aria-hidden="true"
      >
        {pieces.map((piece, i) => (
          // oxlint-disable-next-line react/no-array-index-key -- a die is its place on the tray
          <Die
            key={`${String(i)} ${String(piece.sides)}`}
            piece={piece}
            seen={lie(piece, i, Infinity)}
          />
        ))}
      </svg>
    </div>
  );
}
