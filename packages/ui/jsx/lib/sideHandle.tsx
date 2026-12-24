/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import type { SideShape } from './appSides';
import { useWords } from './context';

import s from './appLayout.module.css';

type HandleProps = {
  handleRef: { current: HTMLDivElement | null };
  shape: SideShape;
  /** The id of the side it resizes, and what that side is called. */
  controls: string;
  label: string;
  width: number;
};

/** The edge of a side, to drag and to move with the keys. */
export function SideHandle({ handleRef, shape, controls, label, width }: HandleProps) {
  const words = useWords();
  return (
    <div
      ref={handleRef}
      className={cx(s['handle'], shape.side === 'start' && s['is-start'])}
      role="separator"
      tabIndex={0}
      aria-label={words.resize(label)}
      aria-controls={controls}
      aria-orientation="vertical"
      aria-valuenow={width}
      aria-valuemin={shape.limits.min}
      aria-valuemax={shape.limits.max}
    />
  );
}
