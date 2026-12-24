/** @jsxImportSource #jsx */
import { Button, Dice, FormField, Stack, TextField } from '@soroe/ui/preact';

import { useState } from '#jsx';

type Rolled = { id: number; text: string };

/** A field for the dice, the dice, and the last five rolls. */
export function DiceTable() {
  const [dice, setDice] = useState('2d6 + 3');
  const [rolls, setRolls] = useState<Rolled[]>([]);
  return (
    <Stack>
      <FormField id="dice-to-roll" label="Dice to roll">
        {(control) => (
          <TextField
            {...control}
            value={dice}
            onInput={(event: { currentTarget: HTMLInputElement }) =>
              setDice(event.currentTarget.value)
            }
          />
        )}
      </FormField>
      <Dice
        dice={dice}
        onRoll={({ total }) =>
          setRolls((before) => [
            { id: (before[0]?.id ?? 0) + 1, text: `${dice}: ${String(total)}` },
            ...before.slice(0, 4),
          ])
        }
      />
      {rolls.length === 0 ? null : (
        <Stack>
          <ol reversed>
            {rolls.map(({ id, text }) => (
              <li key={id}>{text}</li>
            ))}
          </ol>
          <Button onClick={() => setRolls([])}>Clear</Button>
        </Stack>
      )}
    </Stack>
  );
}
