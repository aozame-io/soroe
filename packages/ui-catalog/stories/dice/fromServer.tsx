/** @jsxImportSource #jsx */
import { Button, Dice, rollDice, Stack, type DiceRoll } from '@soroe/ui/preact';

import { useState } from '#jsx';

/** In an app this is a request, and the server calls `rollDice`. */
const askServer = (): Promise<DiceRoll> => Promise.resolve(rollDice('1d20 + 2'));

/** The app has the button, and the dice show what the server sent. */
export function FromServer() {
  const [roll, setRoll] = useState<DiceRoll | null>(null);
  const rollForAll = async (): Promise<void> => setRoll(await askServer());
  return (
    <Stack>
      <Dice dice="1d20 + 2" roll={roll} />
      <Button onClick={() => void rollForAll()}>Roll for everyone</Button>
    </Stack>
  );
}
