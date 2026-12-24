/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { InlineEdit, type InlineEditProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Text that turns into a field where it stands, such as the title of a page or a name in a row.
 *
 * - A press, or Enter on it, starts. Enter or leaving the field saves, Escape takes the old text back
 * - `onSave` gets the new text. Keep it in the state of the app, and send it from there
 * - In a form that is sent as a whole, use a `TextField`
 */
const meta: Meta<InlineEditProps> = {
  title: 'Components/InlineEdit',
  component: InlineEdit,
  args: { label: 'Title', value: 'Quarterly report', placeholder: 'Add a title' },
  argTypes: { onSave: { control: false }, editLabel: { control: false } },
};
export default meta;

function Kept({ value: first, ...props }: InlineEditProps) {
  const [value, setValue] = useState(first);
  return <InlineEdit {...props} value={value} onSave={setValue} />;
}

export const Default: StoryObj<InlineEditProps> = {
  render: (args) => <Kept {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const text = (name: string) => canvas.getByRole('button', { name: `${name}, Edit Title` });
    // The focus moves once the other of the two is drawn
    const field = async () => {
      await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Title' })).toHaveFocus());
      return canvas.getByRole('textbox', { name: 'Title' });
    };
    await userEvent.click(text('Quarterly report'));
    await userEvent.clear(await field());
    await userEvent.type(await field(), 'Yearly report{Enter}');
    await waitFor(() => expect(text('Yearly report')).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await userEvent.type(await field(), ' draft{Escape}');
    await waitFor(() => expect(text('Yearly report')).toHaveFocus());
  }),
};
/** While there is no text, the `placeholder` says what goes there. */
export const Empty: StoryObj<InlineEditProps> = {
  args: { value: '' },
  render: (args) => <Kept {...args} />,
};

function Sent({ value: first, ...props }: InlineEditProps) {
  const [value, setValue] = useState(first);
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready');
  return (
    <InlineEdit
      {...props}
      value={value}
      busy={state === 'busy'}
      error={state === 'failed' ? 'It could not be saved.' : undefined}
      onSave={(next) => {
        const isSecond = state === 'failed';
        setState('busy');
        setTimeout(() => {
          if (isSecond) setValue(next);
          setState(isSecond ? 'ready' : 'failed');
        }, 600);
      }}
    />
  );
}

/**
 * While it is saved (`busy`) the new text shows already. Here the first try fails: the old text is
 * back with the `error` beside it, and the field starts with what was typed.
 */
export const Failure: StoryObj<InlineEditProps> = {
  render: (args) => <Sent {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = async () => {
      await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Title' })).toHaveFocus());
      return canvas.getByRole('textbox', { name: 'Title' });
    };
    await userEvent.click(canvas.getByRole('button'));
    await userEvent.clear(await field());
    await userEvent.type(await field(), 'Yearly report{Enter}');
    await expect(canvas.getByRole('button')).toHaveTextContent('Yearly report');
    await waitFor(() =>
      expect(canvas.getByRole('alert')).toHaveTextContent('It could not be saved.'),
    );
    await expect(canvas.getByRole('button')).toHaveTextContent('Quarterly report');
    await userEvent.click(canvas.getByRole('button'));
    await expect(await field()).toHaveValue('Yearly report');
  }),
};
