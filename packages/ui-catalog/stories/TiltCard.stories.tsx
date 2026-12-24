/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Stack, TiltCard, type CardFinish, type TiltCardProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

import s from './cards/cards.module.css';

const FINISHES: readonly { finish: CardFinish; name: string; color: string }[] = [
  { finish: 'gloss', name: 'Gloss', color: '#5a1846' },
  { finish: 'matte', name: 'Matte', color: '#1f4330' },
  { finish: 'metal', name: 'Metal', color: '#2c2f36' },
  { finish: 'holo', name: 'Holo', color: '#2b2466' },
];

/**
 * A card with anything on it, that is turned by hand.
 *
 * - Drag it: it stays under the finger and swings back when it is let go. A flick or a press turns it over
 * - Under a mouse it leans, and the light moves over it. `finish` says what it is made of
 * - The button below does the same without dragging. Whoever asked for less motion gets the other side at once
 * - A finger that goes up or down still scrolls the page
 */
const meta: Meta<TiltCardProps> = {
  title: 'Components/TiltCard',
  component: TiltCard,
  args: {
    label: 'Library card',
    color: '#12355b',
    children: (
      <Stack>
        <strong>City Library</strong>
        <span>Borrow up to ten books</span>
      </Stack>
    ),
    back: <span>Return it at any desk.</span>,
  },
};
export default meta;
type Story = StoryObj<TiltCardProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const front = canvas.getByText('Borrow up to ten books');
    await expect(front.closest('[aria-hidden="true"]')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Show the back' }));
    await expect(front.closest('[aria-hidden="true"]')).not.toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Show the front' }));
    await expect(front.closest('[aria-hidden="true"]')).toBeNull();
  }),
};
/** What it is made of shows when it moves. */
export const Finishes: Story = {
  render: () => (
    <div className={s['finishes']}>
      {FINISHES.map(({ finish, name, color }) => (
        <TiltCard key={finish} label={name} finish={finish} color={color}>
          <strong>{name}</strong>
        </TiltCard>
      ))}
    </div>
  ),
};
/** Without a back it leans and swings back, but does not turn over. */
export const OneSide: Story = { args: { back: undefined } };
/** For a card that was just added: it comes in with a turn. */
export const Appears: Story = { args: { appears: true } };
