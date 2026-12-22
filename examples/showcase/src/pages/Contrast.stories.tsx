import type { Meta, StoryObj } from '@soroe/soroe';

/** The same hint, before and after the accessibility check. */
function Hint({ faint = false }: { faint?: boolean }) {
  return (
    <p className={faint ? 'hint hint--faint' : 'hint'}>
      Grind the beans just before you brew. They keep for six weeks in a closed bag.
    </p>
  );
}

const meta = {
  title: 'Quality/Accessibility',
  component: Hint,
  parameters: {
    tools: ['vision'],
    tryThis: {
      feature: 'Accessibility checks',
      steps: [
        'Too faint: open Accessibility. The violation names the element and the rule.',
        'Highlight it on the canvas with the eye button.',
        'Fixed: the same text passes. In CI, `soroe test` fails on violations.',
        'Vision simulator in the toolbar: blur, color blindness, grayscale.',
      ],
      docs: 'writing-tests/accessibility-testing',
    },
  },
} satisfies Meta<typeof Hint>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Fails on purpose: gray on white with a contrast of 1.9. `todo` reports it without failing CI. */
export const TooFaint: Story = {
  args: { faint: true },
  parameters: { a11y: { test: 'todo' } },
};
export const Fixed: Story = {};
