/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactElement } from '#jsx';

import { cx, styleOf } from './cx';
import type { LegendEntry } from './paint';
import { patternId, TILES } from './patternId';
import type { MapWords } from './words';

import s from './map.module.css';

/**
 * The patterns of the kinds: each is its color with a drawing in the color of the surface over it.
 * The first kind is plain. `size` is the side of a tile on the sheet.
 */
export function Patterns({
  uid,
  fills,
  size,
}: {
  uid: string;
  fills: readonly string[];
  size: number;
}) {
  return (
    <defs>
      {fills.map((fill, kind) => (
        <pattern
          // oxlint-disable-next-line react/no-array-index-key -- the kinds are in a fixed order
          key={kind}
          id={patternId(uid, kind)}
          width={size}
          height={size}
          patternUnits="userSpaceOnUse"
          viewBox="0 0 8 8"
        >
          <rect width="8" height="8" style={{ fill }} />
          <path d={TILES[kind % TILES.length] ?? ''} className={s['tile']} />
        </pattern>
      ))}
    </defs>
  );
}

/** The mark of a legend entry: its color, with its pattern where the map has patterns. */
function Key({ entry, uid }: { entry: LegendEntry; uid: string | undefined }) {
  if (uid === undefined || entry.kind === undefined)
    return <span className={s['key']} style={styleOf({ '--mark': entry.fill })} />;
  return (
    <svg className={s['key']} viewBox="0 0 16 16" aria-hidden="true">
      <rect width="16" height="16" fill={`url(#${patternId(uid, entry.kind)})`} />
    </svg>
  );
}

export function Legend({
  entries,
  isSteps,
  uid,
}: {
  entries: readonly LegendEntry[];
  isSteps: boolean;
  uid: string | undefined;
}) {
  return (
    <ul className={cx(s['legend'], isSteps && s['is-steps'])}>
      {entries.map((entry) => (
        <li key={`${entry.fill} ${entry.label}`} className={s['entry']}>
          <Key entry={entry} uid={uid} />
          {entry.label}
        </li>
      ))}
    </ul>
  );
}

export type TableRow = { id: string; name: string; value: string; kind: string };

/** What the map shows, as a table: for those who do not see the map, or want the exact numbers. */
export function DataTable({
  label,
  heads,
  rows,
}: {
  label: string;
  heads: { country: string; value: string | undefined; kind: string | undefined };
  rows: readonly TableRow[];
}) {
  return (
    <table className={s['table']}>
      <caption className={s['hidden']}>{label}</caption>
      <thead>
        <tr>
          <th scope="col" className={cx(s['cell'], s['is-name'], s['is-head'])}>
            {heads.country}
          </th>
          {heads.kind === undefined ? null : (
            <th scope="col" className={cx(s['cell'], s['is-text'], s['is-head'])}>
              {heads.kind}
            </th>
          )}
          {heads.value === undefined ? null : (
            <th scope="col" className={cx(s['cell'], s['is-head'])}>
              {heads.value}
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ id, name, value, kind }) => (
          <tr key={id}>
            <th scope="row" className={cx(s['cell'], s['is-name'])}>
              {name}
            </th>
            {heads.kind === undefined ? null : (
              <td className={cx(s['cell'], s['is-text'])}>{kind}</td>
            )}
            {heads.value === undefined ? null : <td className={s['cell']}>{value}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export type TipAt = {
  id: string;
  /** Where it is on the map, as parts of its width and height. */
  x: number;
  y: number;
};

/** The name of a shape and what is known about it, beside the pointer or the shape in focus. */
export function Tip({ at, name, lines }: { at: TipAt; name: string; lines: readonly string[] }) {
  return (
    <div
      className={cx(s['tip'], at.x > 0.5 && s['is-end'], at.y > 0.6 && s['is-above'])}
      style={styleOf({ left: `${(at.x * 100).toFixed(2)}%`, top: `${(at.y * 100).toFixed(2)}%` })}
      aria-hidden="true"
      data-tip={at.id}
    >
      <div className={s['tip-title']}>{name}</div>
      {lines.map((line) => (
        <div key={line} className={s['tip-value']}>
          {line}
        </div>
      ))}
    </div>
  );
}

const ICONS = {
  in: 'M8 3v10M3 8h10',
  out: 'M3 8h10',
  all: 'M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3',
};

function Tool({ label, icon, name }: { label: string; icon: string; name: string }): ReactElement {
  return (
    <button type="button" className={s['tool']} aria-label={label} title={label} data-zoom={name}>
      <svg viewBox="0 0 16 16" className={s['tool-icon']} aria-hidden="true">
        <path d={icon} />
      </svg>
    </button>
  );
}

/** The buttons for zooming. What they do is listened for on the map (`data-zoom`). */
export function ZoomTools({ words, isZoomed }: { words: MapWords; isZoomed: boolean }) {
  return (
    <div className={s['tools']}>
      <Tool label={words.zoomIn} icon={ICONS.in} name="in" />
      <Tool label={words.zoomOut} icon={ICONS.out} name="out" />
      {isZoomed ? <Tool label={words.reset} icon={ICONS.all} name="all" /> : null}
    </div>
  );
}
