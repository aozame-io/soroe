/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ArrowUpDownIcon, PlusIcon, ResetIcon, TrashIcon } from '#icons';
import { ToolButton } from '#soroe-ui';

import type { Commands } from './editor/commands';
import { withLine } from './editor/edits';
import { NumberRow } from './fields';
import type { SomeProps } from './formatParts';
import type { Line } from './model';

import s from './panel.module.css';

/** What a mouse does on the line itself: its corners, its direction and the place of its text. */
export function BendPart({
  editor,
  commands,
  words,
  ids,
  line,
}: SomeProps & { commands: Commands; line: Line }) {
  const isOnly = ids.length === 1;
  const corners = commands.corners();
  const setText = (change: Partial<Line['textAt']>): void => {
    editor.edit((page) => withLine(page, ids, { textAt: { ...line.textAt, ...change } }), {
      group: `${line.id} text`,
    });
  };
  return (
    <section className={s['part']} aria-label={words.way}>
      <h3 className={s['title']}>{words.way}</h3>
      {corners.map((corner, i) => (
        // They have no name but their number
        // eslint-disable-next-line react/no-array-index-key
        <div key={i} role="group" aria-label={words.corner(i + 1)} className={s['corner']}>
          {(['x', 'y'] as const).map((axis) => (
            <NumberRow
              key={axis}
              label={words[axis]}
              value={corner[axis]}
              onChange={(value) => commands.putCorner(i, { ...corner, [axis]: value })}
            />
          ))}
          <ToolButton
            icon={<TrashIcon />}
            label={words.removeCorner(i + 1)}
            onClick={() => commands.putCorner(i, undefined)}
          />
        </div>
      ))}
      <div className={s['tools']}>
        {isOnly ? (
          <ToolButton
            icon={<PlusIcon />}
            label={words.addCorner}
            onClick={() => commands.addCorner()}
          />
        ) : null}
        <ToolButton
          icon={<ArrowUpDownIcon />}
          label={words.turnAround}
          onClick={() => commands.turnAround()}
        />
        <ToolButton
          icon={<ResetIcon />}
          label={words.straighten}
          disabled={!commands.isBent()}
          onClick={() => commands.straighten()}
        />
      </div>
      {isOnly && line.text.length > 0 ? (
        <>
          <NumberRow
            label={words.textAlong}
            value={Math.round((line.textAt.x + 1) * 500) / 10}
            min={0}
            max={100}
            unit="%"
            onChange={(value) => setText({ x: value / 50 - 1 })}
          />
          <NumberRow
            label={words.textBeside}
            value={line.textAt.y}
            onChange={(y) => setText({ y })}
          />
        </>
      ) : null}
    </section>
  );
}
