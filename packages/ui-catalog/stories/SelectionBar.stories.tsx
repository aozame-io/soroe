/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Button, SearchField, SelectionBar, type SelectionBarProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

const quiet = { quiet: true, size: 's' } as const;

/**
 * How many rows or files are chosen, and what can be done with them.
 *
 * - Put it over a `FileBrowser` or a `DataTable`, and leave it there with 0 chosen too: it keeps its
 *   height, so nothing jumps. `idle` stands in its place then
 * - Screen readers hear how many are chosen when it changes
 * - Two or three actions as quiet buttons, the others in a `Menu`
 */
const meta: Meta<SelectionBarProps> = {
  title: 'Components/SelectionBar',
  component: SelectionBar,
  args: {
    count: 3,
    onClear: fn(),
    children: (
      <>
        <Button {...quiet}>Download</Button>
        <Button {...quiet}>Move to the trash</Button>
      </>
    ),
    idle: <SearchField aria-label="Search here" placeholder="Search here" />,
  },
  argTypes: { children: { control: false }, idle: { control: false } },
};
export default meta;

export const Default: StoryObj<SelectionBarProps> = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('3 selected');
    await userEvent.click(canvas.getByRole('button', { name: 'Clear the selection' }));
    await expect(args.onClear).toHaveBeenCalledTimes(1);
  }),
};
/** `idle` is there while nothing is chosen. */
export const NothingChosen: StoryObj<SelectionBarProps> = { args: { count: 0 } };
