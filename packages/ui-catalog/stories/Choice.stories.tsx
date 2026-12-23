/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Choice, Choices, type ChoicesProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * 選択肢です。1 つだけ選ぶなら `radio`、いくつでも選べるなら `checkbox`。
 *
 * - `Choices` でまとめ、`label` に質問を書く。`radio` は同じ `name` を付ける
 * - 選択肢が 6 つを超えたら `Select`、押した時に効く入・切は `Switch`
 */
const meta: Meta<ChoicesProps> = {
  title: '部品/Choice',
  component: Choices,
  subcomponents: { Choice },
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
