import type { Meta, StoryObj } from '@soroe/soroe';

import './BrowserSupport.css';

function BrewTip({ modern = true }: { modern?: boolean }) {
  return (
    <p className={modern ? 'brew-tip' : 'hint'}>
      Pour in circles, from the middle to the edge, and give the coffee half a minute to rise.
    </p>
  );
}

const meta = {
  title: 'Quality/Browser support',
  component: BrewTip,
  parameters: {
    baseline: { disable: false },
    tryThis: {
      feature: 'Baseline checks',
      steps: [
        'New CSS: open Baseline. It lists what some browsers do not support yet.',
        'Show on the canvas outlines the elements that use a feature.',
        'corner-shape is under "covered", because it stands inside @supports.',
        'Widely Available: nothing to report. With `test: "error"`, `soroe test` keeps it that way.',
      ],
      docs: 'writing-tests/baseline',
    },
  },
} satisfies Meta<typeof BrewTip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NewCSS: Story = {};
export const WidelyAvailable: Story = {
  args: { modern: false },
  parameters: { baseline: { test: 'error' } },
};
