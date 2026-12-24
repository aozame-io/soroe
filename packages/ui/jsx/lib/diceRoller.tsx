/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, useState } from '#jsx';

import { Button } from '../button';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { parseDice, rollDice, writeDice, writeSum, type DiceRoll } from './dice';
import { throwsFor, type Throw } from './diceThrow';
import { DiceTray } from './diceTray';

import s from './dice.module.css';

export type DiceProps = LookProps & {
  /** What is rolled, as players write it: `d20`, `2d6 + 3`, `1d8 + 1d4`. Dice have 4, 6, 8, 10, 12, 20 or 100 sides; up to 20 dice. */
  dice?: string;
  /** Called when the dice have come to rest, with each value and the total. */
  onRoll?: (roll: DiceRoll) => void;
  /** A roll made elsewhere, such as on your server; `null` before the first one. A new object is thrown onto the tray. There is no button then: your app decides when to roll. */
  roll?: DiceRoll | null;
  /** Its name for screen readers. Left out, `Dice` in the language of the app. */
  label?: string;
};

type Shown = {
  roll: DiceRoll;
  /** What was asked for: another `dice` starts anew. */
  of: string;
  /** Undefined for a roll that was there from the start, and lies there. */
  throws: readonly Throw[] | undefined;
};

/** As many as are drawn: a die of 100 sides is two. */
const drawnCount = (roll: DiceRoll): number =>
  roll.dice.reduce((sum, { sides }) => sum + (sides === 100 ? 2 : 1), 0);

/**
 * Dice that are thrown onto a tray, with a button, a press or a flick, and the total. Each side is as
 * likely as any other. For the numbers alone there is `rollDice`.
 */
export function Dice({ dice = '1d6', onRoll, roll, label, ...look }: DiceProps) {
  const words = useWords();
  const [thrown, setThrown] = useState<Shown | undefined>(
    roll === undefined || roll === null ? undefined : { roll, of: dice, throws: undefined },
  );
  const [isRolling, setIsRolling] = useState(false);
  const givenRef = useRef(roll);

  const throwNow = (next: DiceRoll, way?: number): void => {
    setThrown({ roll: next, of: dice, throws: throwsFor(drawnCount(next), way) });
    setIsRolling(true);
  };
  useEffect(() => {
    if (givenRef.current === roll) return;
    givenRef.current = roll;
    if (roll === undefined || roll === null) {
      setThrown(undefined);
      setIsRolling(false);
    } else throwNow(roll);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only another roll is thrown
  }, [roll]);

  const isGiven = roll !== undefined;
  // What was rolled with other dice does not come back with them
  useEffect(() => {
    if (isGiven || thrown === undefined || thrown.of === dice) return;
    setThrown(undefined);
    setIsRolling(false);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only other dice take it away
  }, [dice]);
  const set = parseDice(dice);
  const shown = isGiven || thrown?.of === dice ? thrown : undefined;
  if (set === undefined && shown === undefined) {
    return (
      <div {...lookOf(s['dice'], look)} role="group" aria-label={label ?? words.dice}>
        <p className={s['wrong']}>{words.notDice(dice)}</p>
      </div>
    );
  }
  // Another `dice` in the middle of a roll: that roll is not seen to its end
  const rolls = isRolling && shown !== undefined;
  const start = (way?: number): void => {
    if (!rolls && set !== undefined) throwNow(rollDice(dice), way);
  };
  const lying = shown?.roll ?? {
    dice: (set?.dice ?? []).map((sides) => ({ sides, value: sides })),
    modifier: 0,
    total: 0,
  };
  return (
    <div {...lookOf(s['dice'], look)} role="group" aria-label={label ?? words.dice}>
      <DiceTray
        dice={lying.dice}
        throws={shown?.throws}
        onRest={() => {
          setIsRolling(false);
          if (shown !== undefined) onRoll?.(shown.roll);
        }}
        onThrow={isGiven ? undefined : start}
      />
      <div className={s['bar']}>
        {isGiven ? null : (
          <Button tone="primary" onClick={() => start()}>
            {words.rollDice}
          </Button>
        )}
        {/* Empty while they roll, so that the same total twice is said twice */}
        <span className={s['result']} role="status">
          {rolls ? null : shown === undefined ? (
            set !== undefined && <span className={s['sum']}>{writeDice(set)}</span>
          ) : (
            <>
              <span className={s['sum']}>{writeSum(shown.roll)}</span>
              <strong className={s['total']}>{String(shown.roll.total)}</strong>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
