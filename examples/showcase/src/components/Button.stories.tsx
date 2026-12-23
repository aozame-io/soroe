import type { Meta, StoryObj } from '@soroe/soroe';
import { linkTo } from '@soroe/soroe/addons/links';
import { expect, fn } from '@soroe/soroe/test';

import { Button } from './Button';
import { ButtonSheet, ButtonStates } from './ButtonSheet';
import { Icon } from './Icon';

/** The addon forces these states on the buttons of ButtonSheet */
const pseudo = {
  hover: ['.state-hover .button'],
  focusVisible: ['.state-focus .button'],
  active: ['.state-pressed .button'],
};

/** Buttons start an action. Use **one** `primary` button per view. */
const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['version:2.1.0', 'status:ready'],
  args: { label: 'Add to cart', variant: 'primary', size: 'medium', onClick: fn() },
  argTypes: {
    icon: {
      options: ['none', 'bag', 'cup', 'heart', 'bin'],
      mapping: {
        none: undefined,
        bag: <Icon name="bag" />,
        cup: <Icon name="cup" />,
        heart: <Icon name="heart" />,
        bin: <Icon name="bin" />,
      },
      control: 'inline-radio',
    },
  },
  parameters: {
    tools: ['themes', 'pseudo', 'measure', 'color'],
    design: [
      { type: 'image', name: 'Spec', url: './button-spec.svg' },
      { type: 'link', name: 'Guidelines', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/' },
    ],
    tryThis: {
      feature: 'Controls, actions, design specs and tag badges',
      steps: [
        'Controls: type another label, pick a variant and an icon.',
        'Click the button, then open Actions: every call is logged with its arguments.',
        'Design: the spec sits next to the component. Lay it over the story, move it with X and Y, then switch on Difference to see where the two differ.',
        'Toolbar: measure the button, outline its elements, or switch the Theme.',
      ],
      docs: 'essentials/controls',
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Everything the button can be, on one page. The controls change all of it. */
export const Overview: Story = {
  args: { label: 'Save', size: 'large', icon: 'heart' },
  parameters: {
    layout: 'fullscreen',
    pseudo,
    tryThis: {
      feature: 'One component, every look',
      steps: [
        'Controls: type another label or pick an icon. Every button follows.',
        'Theme menu: Indigo, Forest or Sunset. The sun / moon button turns it all dark.',
        'Hover, focus and pressed are held in place by the pseudo states addon.',
        'Open Accessibility: contrast and names of all the buttons are checked at once.',
      ],
      docs: 'essentials/controls',
    },
  },
  render: (args) => <ButtonSheet {...args} />,
};
export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', label: 'Keep browsing' } };
/** For what cannot be undone. Ask before doing it. */
export const Danger: Story = { args: { variant: 'danger', icon: 'bin', label: 'Empty the cart' } };
export const WithIcon: Story = { args: { icon: 'cup', label: 'Brew guide' } };
export const Disabled: Story = { args: { disabled: true, label: 'Sold out' } };

/** Hover, focus and pressed, side by side: no pointer needed. */
export const EveryState: Story = {
  args: { label: 'Save' },
  parameters: {
    pseudo,
    tryThis: {
      feature: 'Pseudo states',
      steps: [
        'Nothing is hovered or focused here: the addon forces the CSS states.',
        'Toolbar: turn a state on for every element of the story.',
        'Switch Theme to Sunset, then the catalog to dark: all states follow.',
      ],
      docs: 'addons/bundled/pseudo-states',
    },
  },
  render: (args) => <ButtonStates {...args} />,
};

/** The click is a test: it runs when the story opens, and with `soroe test` in CI. */
export const ClickIsTested: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const OpensAnotherStory: Story = {
  args: { label: 'Go to checkout', onClick: linkTo('Pages/Checkout', 'Empty') },
  parameters: {
    tryThis: {
      feature: 'Links between stories',
      steps: ['Click the button: it opens the Checkout page, like a click-through prototype.'],
      docs: 'addons/bundled/links',
    },
  },
};

/** The old look, kept until every page has moved. */
export const Legacy: Story = {
  tags: ['deprecated'],
  args: { variant: 'secondary', size: 'large', label: 'Old button' },
};
