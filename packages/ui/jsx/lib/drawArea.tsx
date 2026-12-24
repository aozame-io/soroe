/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useLayoutEffect, useRef, useState, type ReactNode } from '#jsx';

import {
  drawOnArea,
  type AreaBoard,
  type Can,
  type Pen,
  type Shape,
  type Tool as DrawTool,
} from '../../draw/index';
import { cx } from '../../src/dom';
import type { ColorSwatch } from './colorSwatches';
import { useWords } from './context';
import { DrawBar } from './drawBar';
import { COLORS, WIDTHS } from './drawPens';

import s from './drawArea.module.css';

export type DrawAreaProps = {
  /** What is drawn on: a photo, a page of a PDF, a plan, a card. */
  children: ReactNode;
  /** What is under the drawing, for screen readers: `Photo of the kitchen`. */
  label: string;
  /**
   * The drawing, if the app keeps it: what `onChange` told last, or what was saved. Plain data, for
   * JSON, whose places are in thousandths of the width of what is drawn on.
   */
  value?: readonly Shape[];
  /** The drawing at the start, when the app only listens. */
  defaultValue?: readonly Shape[];
  /** Told the whole drawing after each stroke, text, erasing, undo and redo. */
  onChange?: (shapes: readonly Shape[]) => void;
  /** The tools in the bar, in this order. `laser` leaves nothing in the drawing: it is for showing others. */
  tools?: readonly DrawTool[];
  /** The tool in hand at the start. With `none` a finger still scrolls the page over it. */
  defaultTool?: DrawTool;
  /** The colors to draw with, each with a name, in place of the six. The first is in hand at the start. */
  colors?: readonly ColorSwatch[];
  /** Only shows the drawing: no bar, and what is under it can be used. */
  readOnly?: boolean;
  className?: string | undefined;
};

const TOOLS = ['none', 'pen', 'line', 'arrow', 'rectangle', 'ellipse', 'text', 'eraser'] as const;
const NOTHING: Can = { undo: false, redo: false, clear: false };

/**
 * Draws and writes over what is in it, with a mouse, a pen, a finger or the keys. What is drawn stays in
 * its place when the element gets another size.
 */
export function DrawArea({
  children,
  label,
  value,
  defaultValue,
  onChange,
  tools = TOOLS,
  defaultTool = 'none',
  colors,
  readOnly = false,
  className,
}: DrawAreaProps) {
  const words = useWords();
  // Layout effects throughout: a press right after another must meet the tool that was just taken
  const sheetRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<AreaBoard | undefined>(undefined);
  const [can, setCan] = useState(NOTHING);
  const [pen, setPen] = useState<Pen>({
    tool: defaultTool,
    color: colors?.[0]?.value ?? COLORS[0][1],
    width: WIDTHS[1][1],
  });
  const toldRef = useRef({ onChange, words, label, defaultValue });
  useLayoutEffect(() => {
    toldRef.current = { ...toldRef.current, onChange, words, label };
  });
  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    if (sheet === null) return undefined;
    const board = drawOnArea(sheet, {
      name: () => `${toldRef.current.label}. ${toldRef.current.words.drawOver}`,
      label: () => toldRef.current.words.drawTool.text,
      can: setCan,
      changed: (shapes) => toldRef.current.onChange?.(shapes),
      close: () => setPen((now) => ({ ...now, tool: 'none' })),
    });
    boardRef.current = board;
    return () => {
      boardRef.current = undefined;
      board.stop();
    };
  }, []);
  // Before the pen: what is shown first is the drawing of the app
  useLayoutEffect(() => {
    const shapes = value ?? toldRef.current.defaultValue;
    if (shapes !== undefined) boardRef.current?.load(shapes);
  }, [value]);
  const { tool, color, width } = pen;
  const inHand = readOnly ? 'none' : tool;
  useLayoutEffect(() => {
    boardRef.current?.take({ tool: inHand, color, width });
  }, [inHand, color, width, words, label]);
  return (
    <div className={cx(s['draw'], readOnly && s['is-shown'], className)}>
      {readOnly ? null : (
        <DrawBar
          key="bar"
          pen={pen}
          can={can}
          tools={tools}
          colors={colors}
          onPen={(next) => setPen((now) => ({ ...now, ...next }))}
          onAct={(act) => boardRef.current?.act(act)}
        />
      )}
      <div key="area" className={s['area']} role="group" aria-label={label}>
        {children}
        {/* The drawing puts itself in here, beside what the framework draws */}
        <div key="sheet" ref={sheetRef} className={s['sheet']} />
      </div>
    </div>
  );
}
