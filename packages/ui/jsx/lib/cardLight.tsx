/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';

import s from './tiltCard.module.css';

/**
 * What a card is made of: `gloss` like plastic, `matte` like paper, `metal` brushed, and `holo` with
 * the colors of a rainbow that move with the angle.
 */
export type CardFinish = 'gloss' | 'matte' | 'metal' | 'holo';

/** The light on one side of a card, over what is printed on it. */
export function CardLight({ finish }: { finish: CardFinish }) {
  return (
    <div className={cx(s['light'], s[`is-${finish}`])} aria-hidden="true">
      {finish === 'metal' && <div className={s['brushed']} />}
      {finish === 'holo' && <div className={s['rainbow']} />}
      <div className={s['shine']} />
      <div className={s['shade']} />
    </div>
  );
}
