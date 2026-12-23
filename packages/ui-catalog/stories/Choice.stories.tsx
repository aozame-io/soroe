/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Choice, ChoiceCard, Choices, type ChoicesProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Options to choose from: `radio` for exactly one, `checkbox` for any number.
 *
 * - Group them in `Choices` and write the question in `label`. Every `radio` gets the same `name`
 * - For more than six options use `Select`; for on and off that works at once, `Switch`
 * - `ChoiceCard` is the same as a card, for a few choices that need a line of explanation each
 */
const meta: Meta<ChoicesProps> = {
  title: 'Components/Choice',
  component: Choices,
  subcomponents: { Choice, ChoiceCard },
  args: { inline: false },
  argTypes: { children: { control: false } },
};
export default meta;

function Sizes({ inline = false }: { inline?: boolean | undefined }) {
  const [size, setSize] = useState('S');
  return (
    <Choices role="radiogroup" label="Size" inline={inline}>
      {['S', 'M', 'L'].map((name) => (
        <Choice
          key={name}
          type="radio"
          name="size"
          value={name}
          checked={size === name}
          onChange={() => setSize(name)}
        >
          {name}
        </Choice>
      ))}
    </Choices>
  );
}

function Tags() {
  const [chosen, setChosen] = useState<string[]>(['new']);
  return (
    <Choices role="group" label="Tags">
      {['new', 'stable'].map((name) => (
        <Choice
          key={name}
          type="checkbox"
          checked={chosen.includes(name)}
          onChange={(on) => setChosen(on ? [...chosen, name] : chosen.filter((x) => x !== name))}
        >
          {name}
        </Choice>
      ))}
    </Choices>
  );
}

export const One: StoryObj<ChoicesProps> = {
  render: ({ inline }) => <Sizes inline={inline} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('M'));
    await expect(await canvas.findByRole('radio', { name: 'M', checked: true })).toBeVisible();
    await expect(canvas.getByRole('radio', { name: 'S' })).not.toBeChecked();
  }),
};
export const Inline: StoryObj<ChoicesProps> = {
  args: { inline: true },
  render: ({ inline }) => <Sizes inline={inline} />,
};
export const Several: StoryObj<ChoicesProps> = {
  render: () => <Tags />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('stable'));
    await expect(
      await canvas.findByRole('checkbox', { name: 'stable', checked: true }),
    ).toBeVisible();
    await expect(canvas.getByRole('checkbox', { name: 'new' })).toBeChecked();
  }),
};

const PLANS = [
  { id: 'free', title: 'Free', more: 'Three projects, one member.' },
  { id: 'team', title: 'Team', more: 'Any number of projects, ten members.' },
  { id: 'company', title: 'Company', more: 'Single sign-on and an audit log.' },
];
function Plans() {
  const [plan, setPlan] = useState('team');
  return (
    <Choices role="radiogroup" label="Plan" inline>
      {PLANS.map(({ id, title, more }) => (
        <ChoiceCard
          key={id}
          type="radio"
          name="plan"
          value={id}
          title={title}
          checked={plan === id}
          disabled={id === 'company'}
          onChange={() => setPlan(id)}
        >
          {more}
        </ChoiceCard>
      ))}
    </Choices>
  );
}
/** As cards: the whole card can be pressed, and the keys are those of radio buttons. */
export const Cards: StoryObj<ChoicesProps> = {
  render: () => <Plans />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('radio', { name: /Team/u })).toBeChecked();
    await userEvent.click(canvas.getByText('Three projects, one member.'));
    await expect(await canvas.findByRole('radio', { name: /Free/u, checked: true })).toBeVisible();
    await expect(canvas.getByRole('radio', { name: /Company/u })).toBeDisabled();
  }),
};
