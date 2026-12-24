/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ToolButton } from '#soroe-ui';

import type { Commands } from './editor/commands';
import type { TableAxis } from './editor/tableEdits';
import { NumberRow } from './fields';
import { TableIcon, type TableIconName } from './tableIcon';
import type { DiagramWords } from './words';

import s from './panel.module.css';

const MOST = 100;

/** The rows, columns and cells of the chosen table, or of the one that the chosen cells are in. */
export function TablePart({ commands, words }: { commands: Commands; words: DiagramWords }) {
  const table = commands.table();
  if (table === undefined) return null;
  const { rows, columns, isPart, canMerge, canSplit, canMove } = table;
  const button = (name: TableIconName, onClick: () => void, disabled = false) => (
    <ToolButton
      key={name}
      icon={<TableIcon name={name} />}
      label={words.tableActions[name]}
      disabled={disabled}
      onClick={onClick}
    />
  );
  const lines = (axis: TableAxis) => (
    <div className={s['tools']}>
      {button(`${axis}-before`, () => commands.addLine(axis, true))}
      {button(`${axis}-after`, () => commands.addLine(axis))}
      {button(`${axis}-back`, () => commands.moveLines(axis, -1), !canMove(axis, -1))}
      {button(`${axis}-on`, () => commands.moveLines(axis, 1), !canMove(axis, 1))}
      {button(`${axis}-remove`, () => commands.removeLines(axis))}
      {button(`${axis}-select`, () => commands.selectLines(axis))}
    </div>
  );
  return (
    <section className={s['part']} aria-label={words.table}>
      <h3 className={s['title']}>{words.table}</h3>
      {isPart ? (
        <>
          {lines('row')}
          {lines('column')}
          <div className={s['tools']}>
            {button('merge', commands.mergeCells, !canMerge)}
            {button('split', commands.splitCells, !canSplit)}
            {button('table', commands.selectTable)}
          </div>
        </>
      ) : (
        <>
          <NumberRow
            label={words.rows}
            value={rows}
            min={1}
            max={Math.max(MOST, rows)}
            onChange={(count) => commands.resizeTable('row', Math.round(count))}
          />
          <NumberRow
            label={words.columns}
            value={columns}
            min={1}
            max={Math.max(MOST, columns)}
            onChange={(count) => commands.resizeTable('column', Math.round(count))}
          />
          {canSplit ? (
            <div className={s['tools']}>{button('split', commands.splitCells)}</div>
          ) : null}
        </>
      )}
    </section>
  );
}
