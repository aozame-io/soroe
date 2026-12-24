/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  ArrowUpRightIcon,
  CircleIcon,
  EraserIcon,
  LaserPointerIcon,
  LineIcon,
  PencilIcon,
  PointerIcon,
  RedoIcon,
  SquareIcon,
  TrashIcon,
  TypeIcon,
  UndoIcon,
  type Icon as Drawing,
} from '#icons';

import { historyKey, type Act, type Can, type Pen, type Tool as DrawTool } from '../../draw/index';
import { ariaBool } from '../aria';
import { Icon } from '../icon';
import { Tool, ToolButton, ToolSeparator } from '../toolbar';
import type { ColorSwatch } from './colorSwatches';
import { useWords } from './context';
import { COLORS, WIDTHS } from './drawPens';

import s from './drawArea.module.css';

const ICONS: Record<DrawTool, Drawing> = {
  none: PointerIcon,
  laser: LaserPointerIcon,
  pen: PencilIcon,
  line: LineIcon,
  arrow: ArrowUpRightIcon,
  rectangle: SquareIcon,
  ellipse: CircleIcon,
  text: TypeIcon,
  eraser: EraserIcon,
};

type Props = {
  pen: Pen;
  can: Can;
  tools: readonly DrawTool[];
  colors: readonly ColorSwatch[] | undefined;
  onPen: (pen: Partial<Pen>) => void;
  onAct: (act: Act) => void;
};

/** The tools, colors and widths, and what can be done with the whole drawing. */
export function DrawBar({ pen, can, tools, colors, onPen, onAct }: Props) {
  const words = useWords();
  const swatches =
    colors ?? COLORS.map(([name, value]) => ({ value, title: words.drawColors[name] }));
  const acts = [
    ['undo', UndoIcon, words.undo],
    ['redo', RedoIcon, words.redo],
    ['clear', TrashIcon, words.eraseAll],
  ] as const;
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Ctrl+Z は近道。中の「元に戻す」と「やり直す」が同じことをする
    <div
      className={s['bar']}
      role="group"
      aria-label={words.drawTools}
      onKeyDown={(e: Parameters<typeof historyKey>[0] & { preventDefault: () => void }) => {
        const act = historyKey(e);
        if (act === undefined) return;
        e.preventDefault();
        onAct(act);
      }}
    >
      <span className={s['group']} role="group" aria-label={words.drawTools}>
        {tools.map((tool) => {
          const Drawn = ICONS[tool];
          return (
            <ToolButton
              key={tool}
              icon={<Drawn />}
              label={words.drawTool[tool]}
              pressed={tool === pen.tool}
              onClick={() => onPen({ tool })}
            />
          );
        })}
      </span>
      <ToolSeparator />
      <span className={s['group']} role="group" aria-label={words.drawColor}>
        {swatches.map(({ value, title }) => (
          <Tool
            key={value}
            title={title}
            aria-label={title}
            aria-pressed={ariaBool(value === pen.color)}
            onClick={() => onPen({ color: value })}
          >
            <span className={s['color']} style={{ background: value }} />
          </Tool>
        ))}
      </span>
      <ToolSeparator />
      <span className={s['group']} role="group" aria-label={words.drawWidth}>
        {WIDTHS.map(([name, width]) => {
          const title = words.drawWidths[name];
          return (
            <Tool
              key={name}
              title={title}
              aria-label={title}
              aria-pressed={ariaBool(width === pen.width)}
              onClick={() => onPen({ width })}
            >
              <span className={s['width']} style={{ height: `${String(width)}px` }} />
            </Tool>
          );
        })}
      </span>
      <ToolSeparator />
      <span className={s['group']} role="group" aria-label={words.drawing}>
        {acts.map(([act, icon, label]) => (
          // `disabled` would take the focus away from the button that was just pressed
          <Tool
            key={act}
            title={label}
            aria-label={label}
            aria-disabled={ariaBool(!can[act])}
            onClick={() => onAct(act)}
          >
            <Icon name={icon} size="l" />
          </Tool>
        ))}
      </span>
    </div>
  );
}
