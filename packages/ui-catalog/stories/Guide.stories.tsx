/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor, within } from '@soroe/soroe/test';
import { Guide, type GuideProps } from '@soroe/ui/preact';

import { Expenses } from './guideApp';
import { EXPENSE_GUIDE } from './guideSteps';
import { inEnglish } from './language';

/**
 * Walks a person through a task on the screen itself. A card points at one thing after the other.
 *
 * - `target` is a CSS selector, so the screen that is explained does not have to change. What it
 *   finds may come later, such as in a dialog that opens
 * - `action: 'press'` waits until the person has pressed it themselves, and `fill` until they have
 *   filled it in
 * - The page keeps working all the while: nobody is locked in. Escape or the cross ends the guide
 * - `onMissing` tells the app that a step points at something that is no longer there
 */
const meta: Meta<GuideProps> = {
  title: 'Components/Guide',
  component: Guide,
  args: { steps: EXPENSE_GUIDE, open: false, dim: true },
  argTypes: {
    steps: { control: false },
    onEnd: { control: false },
    onStep: { control: false },
    onMissing: { control: false },
  },
};
export default meta;

/** Press “Show me how”. The guide goes into the dialog with the person, and waits for what they do. */
export const Default: StoryObj<GuideProps> = {
  render: (args) => <Expenses guide={args} />,
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    const card = (name: string) => canvas.findByRole('dialog', { name });
    await userEvent.click(canvas.getByRole('button', { name: 'Show me how' }));
    await waitFor(async () => expect(await card('Send your first expense')).toHaveFocus());
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await card('Start a new expense');
    await userEvent.click(canvas.getByRole('button', { name: 'New expense' }));
    const amount = within(await card('How much was it?'));
    await userEvent.click(amount.getByRole('button', { name: 'Next' }));
    await expect(await amount.findByRole('alert')).toHaveTextContent('Fill this in first.');
    await expect(canvas.getByRole('textbox', { name: 'Amount' })).toHaveFocus();
    await userEvent.keyboard('1200');
    await userEvent.click(amount.getByRole('button', { name: 'Next' }));
    const kind = within(await card('What was it for?'));
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Kind' }), 'food');
    await userEvent.click(kind.getByRole('button', { name: 'Next' }));
    await card('Send it');
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    const last = within(await card('That was all'));
    await userEvent.click(last.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(canvasElement.querySelector('[data-guide]')).toBeNull());
    await expect(canvas.getByText('Waiting for your manager.')).toBeVisible();
  }),
};

/** At a step in the middle of the screen: all but what it is about gets darker, and still works. */
export const Shown: StoryObj<GuideProps> = {
  args: { open: true, step: 1 },
  render: (args) => <Expenses guide={args} />,
  play: inEnglish(async ({ canvas }) => {
    await expect(await canvas.findByRole('dialog', { name: 'Start a new expense' })).toBeVisible();
  }),
};

/**
 * What the step is about is gone, because the screen has changed since the guide was written. After
 * 2 seconds the card says so and lets the person go on, and `onMissing` tells the app.
 */
export const Missing: StoryObj<GuideProps> = {
  args: {
    open: true,
    steps: [
      { title: 'Export the list', text: 'Press this button.', target: '#gone', action: 'press' },
      { title: 'That was all' },
    ],
  },
  render: (args) => <Expenses guide={args} />,
  play: inEnglish(async ({ canvas }) => {
    const card = await canvas.findByRole('dialog', { name: 'Export the list' }, { timeout: 4000 });
    await waitFor(() => expect(card).toHaveTextContent('This is not on the screen right now.'));
    await expect(within(card).getByRole('button', { name: 'Next' })).toBeVisible();
  }),
};
