/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Dice, type DiceProps } from '@soroe/ui/preact';

import { DiceTable } from './dice/diceTable';
import { FromServer } from './dice/fromServer';
import { inEnglish } from './language';

/**
 * Dice that are thrown onto a tray and come to rest on what was rolled, with the total.
 *
 * - Press the button or the tray, or flick over the tray: the dice go the way of the flick
 * - `dice` is what players write: `d20`, `2d6 + 3`, `1d8 + 1d4`. There are dice of 4, 6, 8, 10, 12, 20 and
 *   100 sides, up to 20 at once
 * - Each side is as likely as any other. What comes up is settled before the dice move
 * - Screen readers are told the result once the dice lie still. For those who asked for less motion
 *   they lie there at once
 * - `rollDice` gives the numbers alone, on a server too, and `roll` shows a roll made elsewhere
 */
const meta: Meta<DiceProps> = {
  title: 'Components/Dice',
  component: Dice,
  args: { dice: '2d6' },
  argTypes: {
    roll: { control: false },
    size: { options: ['s', 'm', 'l'], control: 'inline-radio' },
  },
};
export default meta;

export const Default: StoryObj<DiceProps> = {
  args: { onRoll: fn() },
};

/** One of each. The die of 100 sides is two: the tens and the ones, and `00` with `0` is 100. */
export const EveryDie: StoryObj<DiceProps> = {
  args: { dice: '1d4 + 1d6 + 1d8 + 1d10 + 1d12 + 1d20 + 1d100' },
};

/** What is added to the dice stands in the sum too. `accent` is the color of the dice. */
export const WithModifier: StoryObj<DiceProps> = {
  args: {
    dice: '2d8 + 3',
    accent: { light: '#b3261e', dark: '#ff8a80' },
    roll: {
      dice: [
        { sides: 8, value: 5 },
        { sides: 8, value: 8 },
      ],
      modifier: 3,
      total: 16,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('5 + 8 + 3 = 16');
  },
};

/** Type your own dice, roll them, and see the last rolls: `onRoll` gives each one. */
export const YourOwnDice: StoryObj<DiceProps> = {
  render: () => <DiceTable />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Dice to roll' });
    await userEvent.clear(field);
    await userEvent.type(field, '3d6 + 1');
    await userEvent.click(canvas.getByRole('button', { name: 'Roll' }));
    const row = await waitFor(() => canvas.getByRole('listitem'), { timeout: 5000 });
    await expect(row).toHaveTextContent(/^3d6 \+ 1: \d+$/u);
    await expect(canvas.getByRole('status')).toHaveTextContent(/^\d \+ \d \+ \d \+ 1 = \d+$/u);
    // Back to the start, so that a picture of the story is always the same
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await userEvent.clear(field);
    await userEvent.type(field, '2d6 + 3');
    await expect(canvas.queryByRole('listitem')).toBeNull();
  }),
};

/** Where all must see the same dice, the server rolls and `roll` shows it. Then the app has its own button. */
export const RolledElsewhere: StoryObj<DiceProps> = {
  render: () => <FromServer />,
};

/** What cannot be read as dice is said in place of them. `parseDice` tells it before. */
export const NotDice: StoryObj<DiceProps> = {
  args: { dice: '2d7' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByText(/cannot be rolled/u)).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
  }),
};
