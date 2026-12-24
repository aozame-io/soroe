/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { inEnglish } from './language';
import { ShopDashboard } from './shop/shopDashboard';

/**
 * The first page of an app for a small shop, to copy. It puts together a period with presets
 * (`DateRangePicker`), numbers with their change (`Stat`), the charts of `@soroe/charts` and widgets
 * that each person arranges (`Dashboard`), without any CSS.
 *
 * - One period on top is for every widget, and each compares it with the period before
 * - "Arrange" turns the editing on. A widget that was removed comes back with "Undo", or out of the menu
 * - Only ids and sizes are kept for a person, so new titles and new widgets need no migration
 */
const meta: Meta<{ editing?: boolean }> = {
  title: 'Examples/Shop overview',
  component: ShopDashboard,
};
export default meta;

export const Default: StoryObj<{ editing?: boolean }> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const revenue = () =>
      canvas.getByRole('heading', { name: 'Revenue' }).closest('li')?.textContent;
    const first = revenue();
    await userEvent.click(canvas.getByRole('button', { name: 'Open the calendar' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Last 7 days' }));
    await waitFor(() => expect(revenue()).not.toBe(first));
  }),
};

/** While it is arranged: every widget has a handle, a corner and a way out. */
export const Arranging: StoryObj<{ editing?: boolean }> = {
  args: { editing: true },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Returns' }));
    await waitFor(() => expect(canvas.queryByRole('heading', { name: 'Returns' })).toBeNull());
    await userEvent.click(await canvas.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(canvas.getByRole('heading', { name: 'Returns' })).toBeVisible());
  }),
};
