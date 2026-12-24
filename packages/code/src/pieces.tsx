/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/* oxlint-disable react/no-array-index-key -- a piece has no name but its place in the line */
import type { Role } from './colors';
import { cx } from './cx';

import s from './code.module.css';

/** A piece of a line; `isChanged` where a diff found other words than on the other side. */
export type DrawnPiece = { text: string; role?: Role | undefined; isChanged?: boolean };

/** The text of a line in its colors. What has none is plain text in the page, without an element. */
export function Pieces({ line }: { line: readonly DrawnPiece[] }) {
  return (
    <>
      {line.map(({ text, role, isChanged = false }, key) =>
        role === undefined && !isChanged ? (
          text
        ) : (
          <span
            key={key}
            className={cx(role !== undefined && s[`is-${role}`], isChanged && s['is-changed'])}
          >
            {text}
          </span>
        ),
      )}
    </>
  );
}
