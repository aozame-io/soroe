/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor, within } from '@soroe/soroe/test';
import {
  Button,
  GuideEditor,
  Stack,
  type GuideDraft,
  type GuideEditorProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { Expenses } from './guideApp';
import { inEnglish } from './language';

/**
 * Makes the steps of a `Guide` on the screen itself, without writing code. For the people in your team
 * who write guides.
 *
 * - “Add a step”, then press what it is about. With Shift, a press opens menus and dialogs as usual
 * - The page keeps working while the panel is open: open a dialog, and the panel goes into it
 * - `onChange` gives steps that are JSON. Keeping them is up to the app, and `Guide` shows them. It
 *   does not need the editor
 */
const meta: Meta<GuideEditorProps> = {
  title: 'Components/GuideEditor',
  component: GuideEditor,
  args: { steps: [], open: true, onChange: fn(), onClose: fn() },
  argTypes: {
    steps: { control: false },
    onChange: { control: false },
    onClose: { control: false },
  },
};
export default meta;

function Editing({ steps: first, open, onChange, onClose }: GuideEditorProps) {
  const [isOpen, setIsOpen] = useState(open);
  const [steps, setSteps] = useState<readonly GuideDraft[]>(first);
  return (
    <>
      <Stack gap="l">
        <Expenses />
        <div>
          <Button onClick={() => setIsOpen(true)}>Edit the guide</Button>
        </div>
      </Stack>
      <GuideEditor
        open={isOpen}
        onClose={() => {
          setIsOpen(false);
          onClose();
        }}
        steps={steps}
        onChange={(next) => {
          setSteps(next);
          onChange(next);
        }}
      />
    </>
  );
}

/** From nothing to a guide of one step, and trying it. */
export const Default: StoryObj<GuideEditorProps> = {
  render: (args) => <Editing {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const panel = within(await canvas.findByRole('dialog', { name: 'Edit the guide' }));
    await userEvent.click(panel.getByRole('button', { name: 'Add a step' }));
    await panel.findByText('Press what this step is about.');
    await userEvent.click(canvas.getByRole('button', { name: 'New expense' }));
    // The press chose it, and did not open the form
    await expect(canvas.queryByRole('textbox', { name: 'Amount' })).toBeNull();
    const title = await panel.findByRole('textbox', { name: 'Title' });
    await waitFor(() => expect(title).toHaveFocus());
    await expect(title).toHaveValue('New expense');
    await userEvent.clear(title);
    await userEvent.type(title, 'Start here');
    await expect(panel.getByRole('combobox', { name: 'Goes on when they' })).toHaveValue('press');
    await userEvent.click(panel.getByRole('button', { name: 'Try from here' }));
    await canvas.findByRole('dialog', { name: 'Start here' });
    await userEvent.keyboard('{Escape}');
    await canvas.findByRole('dialog', { name: 'Edit the guide' });
  }),
};

/** A guide that is there already. The third step is found only by its place, and the panel says so. */
export const Existing: StoryObj<GuideEditorProps> = {
  args: {
    steps: [
      { title: 'Send your first expense', text: 'It takes a minute.' },
      { target: '#new-expense', title: 'Start a new expense', action: 'press' },
      { target: '#expenses > div', title: 'That was all', text: 'Here you see how far it is.' },
    ],
  },
  render: (args) => <Editing {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /That was all/u }));
    await expect(canvas.getByRole('textbox', { name: 'Title' })).toHaveValue('That was all');
    await expect(canvas.getByText(/no name of its own/u)).toBeVisible();
  }),
};
