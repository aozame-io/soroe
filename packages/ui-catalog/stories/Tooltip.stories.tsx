/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Avatar,
  Button,
  HoverCard,
  Link,
  Stack,
  Tooltip,
  type TooltipProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * A few more words for something that can be used. They show on hover or keyboard focus.
 *
 * - Write only what people can do without: on touch screens it may never show
 * - It stays while the pointer moves onto the words. Escape hides it
 * - An icon button does not need it: `IconButton` shows its `label` this way already
 * - `HoverCard` shows a card in the same way, below a link: a preview of what it leads to
 */
const meta: Meta<TooltipProps> = {
  title: 'Components/Tooltip',
  component: Tooltip,
  subcomponents: { HoverCard },
  args: {
    text: 'Everyone in the team sees it.',
    children: (control) => <Button {...control}>Share</Button>,
  },
  argTypes: { children: { control: false } },
};
export default meta;

export const Default: StoryObj<TooltipProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Share' });
    const tip = canvas.getByText('Everyone in the team sees it.');
    await expect(button).toHaveAccessibleDescription('Everyone in the team sees it.');
    await expect(tip).not.toBeVisible();
    await userEvent.hover(button);
    await waitFor(() => expect(tip).toBeVisible());
    await userEvent.hover(tip);
    await expect(tip).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(tip).not.toBeVisible();
  }),
};
/** Shown open. The automatic checks look at its colors and its edges too. */
export const Open: StoryObj<TooltipProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByText('Everyone in the team sees it.')).toBeVisible();
  }),
};
export const WithKeyboard: StoryObj<TooltipProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const tip = canvas.getByText('Everyone in the team sees it.');
    await expect(tip).toBeVisible();
    await userEvent.click(canvas.getByRole('button'));
    await expect(tip).not.toBeVisible();
  }),
};

/**
 * A preview below a link. Everything in it is also on the page that the link leads to, because touch
 * screens and screen readers do not get the card.
 */
export const Card: StoryObj<TooltipProps> = {
  render: () => (
    <Stack row gap="s">
      <span>Owner</span>
      <HoverCard
        card={
          <Stack row gap="m">
            <Avatar name="Ada Lovelace" />
            <span>
              <strong>Ada Lovelace</strong>
              <br />
              <span>Design, Tokyo</span>
            </span>
          </Stack>
        }
      >
        <Link href="#ada">Ada</Link>
      </HoverCard>
    </Stack>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    const card = canvas.getByText('Design, Tokyo');
    await expect(card).not.toBeVisible();
    await userEvent.tab();
    await expect(card).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(card).not.toBeVisible();
    await userEvent.hover(canvas.getByRole('link', { name: 'Ada' }));
    await waitFor(() => expect(card).toBeVisible());
  }),
};
