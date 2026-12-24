/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import {
  Calculator,
  FormField,
  NumberField,
  Popover,
  Stack,
  type CalculatorProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * A desk calculator: the four sums, percent and the sign.
 *
 * - Each sum is done when the next key is pressed, from left to right: `2 + 3 × 4 =` is 20, as on a
 *   calculator on a desk
 * - Tenths are exact: `0.1 + 0.2` is `0.3`. A result shows up to 12 digits
 * - A division by zero and a number too long to show give a message in place of a number. `C` clears it
 * - It takes the keyboard: digits, `+ - * /`, Enter or `=`, Backspace, `%`, and Escape or Delete to
 *   clear
 * - The point, the grouping and the minus sign are those of the language
 * - Nothing is evaluated from text
 */
const meta: Meta<CalculatorProps> = {
  title: 'Components/Calculator',
  component: Calculator,
  argTypes: { size: { options: ['s', 'm', 'l'], control: 'inline-radio' } },
};
export default meta;

export const Default: StoryObj<CalculatorProps> = {
  args: { onResult: fn() },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const display = canvas.getByRole('textbox', { name: 'Result' });
    await expect(display).toHaveValue('0');
    const key = (name: string): HTMLElement => canvas.getByRole('button', { name });
    await userEvent.click(key('2'));
    await userEvent.click(key('Add'));
    await userEvent.click(key('3'));
    await userEvent.click(key('Multiply'));
    await userEvent.click(key('4'));
    await userEvent.click(key('Equals'));
    await expect(display).toHaveValue('20');
    await expect(args.onResult).toHaveBeenLastCalledWith(20, '20');
    await expect(canvas.getByRole('status')).toHaveTextContent('20');
    // A press with the mouse leaves the keyboard in the calculator
    await expect(display).toHaveFocus();
    await userEvent.keyboard('0.1+0.2{Enter}');
    await expect(display).toHaveValue('0.3');
    await userEvent.keyboard('{Escape}');
    await expect(display).toHaveValue('0');
  }),
};

/** What cannot be a number is said in its place, and only `C` goes on from there. */
export const DivisionByZero: StoryObj<CalculatorProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const display = canvas.getByRole('textbox', { name: 'Result' });
    display.focus();
    await userEvent.keyboard('8/0=');
    await expect(display).toHaveValue('Cannot divide by zero');
    await expect(canvas.getByRole('status')).toHaveTextContent('Cannot divide by zero');
    await userEvent.keyboard('5');
    await expect(display).toHaveValue('Cannot divide by zero');
  }),
};

/** The point, the grouping and the minus sign of a language: German here. */
export const InGerman: StoryObj<CalculatorProps> = {
  args: { locale: 'de-DE', defaultValue: '-1234567.5' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toHaveValue('-1.234.567,5');
  },
};

function Price() {
  const [price, setPrice] = useState('1200');
  return (
    <FormField label="Price">
      {(control) => (
        <Stack row gap="s">
          <NumberField
            {...control}
            value={price}
            onInput={(e: { currentTarget: HTMLInputElement }) => setPrice(e.currentTarget.value)}
          />
          <Popover label="Calculator" title="Calculator">
            <Calculator
              key={price}
              defaultValue={price}
              onUse={(_value, text) => {
                setPrice(text);
                document.querySelector<HTMLElement>(':popover-open')?.hidePopover();
              }}
            />
          </Popover>
        </Stack>
      )}
    </FormField>
  );
}

/**
 * Beside a field for an amount: the calculator opens with what stands in the field, and `onUse`
 * puts the result back.
 */
export const ForAField: StoryObj<CalculatorProps> = {
  render: () => <Price />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Calculator' }));
    const display = canvas.getByRole('textbox', { name: 'Result' });
    await waitFor(() => expect(display).toBeVisible());
    await expect(display).toHaveValue('1,200');
    await userEvent.click(canvas.getByRole('button', { name: 'Multiply' }));
    await userEvent.keyboard('1.1');
    await userEvent.click(canvas.getByRole('button', { name: 'Use this number' }));
    await expect(canvas.getByRole('spinbutton', { name: 'Price' })).toHaveValue(1320);
  }),
};
