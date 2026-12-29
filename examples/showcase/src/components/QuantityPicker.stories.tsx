import { useArgs } from '@soroe/soroe/preview-api';
import { expect, fn, waitFor } from '@soroe/soroe/test';

import preview from '../../.soroe/preview';
import { QuantityPicker } from './QuantityPicker';

/** Written with CSF factories: `preview.meta()`, `meta.story()` and tests attached to a story. */
const meta = preview.meta({
  title: 'Components/QuantityPicker',
  component: QuantityPicker,
  args: { value: 2, min: 1, max: 9, onChange: fn() },
  argTypes: { value: { control: { type: 'range', min: 1, max: 9 } } },
  render: function Render(args) {
    const [, updateArgs] = useArgs();
    return (
      <QuantityPicker
        {...args}
        onChange={(value) => {
          args.onChange?.(value);
          updateArgs({ value });
        }}
      />
    );
  },
  parameters: {
    tryThis: {
      feature: 'Stories that change their own args',
      steps: [
        'Press "+" and look at Controls: value follows. Drag value there: the picker follows.',
        'Open the arrow of Default in the sidebar: its tests are listed below it.',
        'Click a test, then open Interactions to see what it did.',
      ],
      docs: 'writing-stories/csf-factories',
    },
  },
});

export const Default = meta.story();

// The tests look for English words
Default.test('adds one', { globals: { locale: 'en' } }, async ({ args, canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: 'One more' }));
  await expect(args.onChange).toHaveBeenCalledWith(3);
  await waitFor(() => expect(canvas.getByRole('spinbutton')).toHaveValue(3));
});

export const Full = meta.story({ args: { value: 9 } });

Full.test(
  'stops at the most',
  { globals: { locale: 'en' } },
  async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'One more' }));
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(canvas.getByRole('spinbutton')).toHaveValue(9);
  },
);
