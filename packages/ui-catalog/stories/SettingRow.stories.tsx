/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  Badge,
  Button,
  Card,
  FormField,
  Select,
  SettingRow,
  Stack,
  Switch,
  TextField,
  UnsavedBar,
  type SettingRowProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * One setting: what it is, what it changes, and its control at the end of the row.
 *
 * - Rows that follow each other get a line between them. Put them straight into a `Card`
 * - A control that needs a label is drawn by a function: the title becomes its label, and the
 *   description is read with it
 * - In a narrow place the control goes below the text by itself. `below` puts it there always
 * - A setting that works at once, as a `Switch`, and fields that are saved with a button do not go
 *   on the same page. The second kind gets an `UnsavedBar`
 */
const meta: Meta<SettingRowProps> = {
  title: 'Components/SettingRow',
  component: SettingRow,
  subcomponents: { UnsavedBar },
  args: { title: 'Weekly summary', description: 'One email on Monday morning.' },
  argTypes: { children: { control: false } },
};
export default meta;

type Story = StoryObj<SettingRowProps>;

export const Default: Story = {
  render: (args) => (
    <Card>
      <SettingRow {...args}>{(control) => <Switch {...control} defaultChecked />}</SettingRow>
    </Card>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('switch', { name: 'Weekly summary' });
    await expect(toggle).toHaveAccessibleDescription('One email on Monday morning.');
    await userEvent.click(canvas.getByText('Weekly summary'));
    await expect(toggle).not.toBeChecked();
  }),
};

/** A switch, a list, a button and a value that is only shown. */
export const Rows: Story = {
  render: () => (
    <Card>
      <SettingRow title="Weekly summary" description="One email on Monday morning.">
        {(control) => <Switch {...control} defaultChecked />}
      </SettingRow>
      <SettingRow title="First day of the week">
        {(control) => (
          <Select {...control} defaultValue="Monday">
            <option>Monday</option>
            <option>Sunday</option>
          </Select>
        )}
      </SettingRow>
      <SettingRow title="Password" description="Changed 3 months ago.">
        <Button>Change…</Button>
      </SettingRow>
      <SettingRow title="Plan">
        <Badge>Free</Badge>
      </SettingRow>
    </Card>
  ),
};

/** `below`: the control takes the whole width, below the text. */
export const Below: Story = {
  render: () => (
    <Card>
      <SettingRow below title="Name of the team" description="Shown in the bar on top.">
        {(control) => <TextField {...control} defaultValue="Our team" />}
      </SettingRow>
    </Card>
  ),
};

function Form({ fails = false }: { fails?: boolean }) {
  const [saved, setSaved] = useState('Our team');
  const [name, setName] = useState(fails ? 'Their team' : saved);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form
      onSubmit={(event: { preventDefault: () => void }) => {
        event.preventDefault();
        setIsBusy(true);
        setError('');
        setTimeout(() => {
          setIsBusy(false);
          if (fails) setError('Could not save. Try again.');
          else setSaved(name);
        }, 600);
      }}
    >
      <Stack>
        <Card>
          <FormField label="Name of the team">
            {(control) => (
              <TextField
                {...control}
                value={name}
                onInput={(event: { target: EventTarget | null }) => {
                  if (event.target instanceof HTMLInputElement) setName(event.target.value);
                }}
              />
            )}
          </FormField>
        </Card>
        <UnsavedBar
          open={name !== saved}
          busy={isBusy}
          error={error}
          onReset={() => {
            setName(saved);
            setError('');
          }}
        />
      </Stack>
    </form>
  );
}

/**
 * `UnsavedBar`: it appears when something is changed, sends the form it is in, and goes once the
 * saved value and the field are the same again. The focus goes back to where it came from.
 */
export const Unsaved: Story = {
  render: () => <Form />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const name = canvas.getByRole('textbox', { name: 'Name of the team' });
    await userEvent.type(name, '!');
    await expect(canvas.getByRole('status')).toHaveTextContent('You have unsaved changes');
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await expect(name).toHaveValue('Our team');
    await expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
  }),
};

/** `error`: why it was not saved, in place of the text. What was typed stays. */
export const SaveFailed: Story = {
  render: () => <Form fails />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Could not save. Try again.');
    await expect(canvas.getByRole('textbox', { name: 'Name of the team' })).toHaveValue(
      'Their team',
    );
  }),
};
