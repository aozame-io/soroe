/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { JsonViewer, type JsonViewerProps } from '@soroe/ui/preact';

import { inEnglish } from './language';
import { LARGE_JSON, LOG_LINES, ORDER_JSON } from './viewers/data';

type Props = JsonViewerProps;

/**
 * JSON as a tree that opens and closes.
 *
 * - It shows what the file says: all digits of a long number, the keys in their order, and a key that
 *   is there twice
 * - The search goes through keys and values. Enter goes to the next one, Shift+Enter back
 * - The chosen value shows whole below, with the way to it: `$.items[0].price`. Both can be copied
 * - Where the text is not JSON, it says in which line and column
 * - A list of more than 100 values comes in groups, so a large file is fine
 */
const meta: Meta<Props> = {
  title: 'Components/JsonViewer',
  component: JsonViewer,
  args: { label: 'Order', text: ORDER_JSON },
};
export default meta;

export const Default: StoryObj<Props> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('searchbox'), 'filter');
    await waitFor(() => expect(canvas.getByText('1 of 1')).toBeVisible());
    await expect(canvas.getByText('$.items[1].name')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Close all' }));
    await waitFor(() => expect(canvas.queryByRole('treeitem', { name: /name/u })).toBeNull());
  }),
};

/** 20,000 values in one list. */
export const ManyValues: StoryObj<Props> = {
  args: { label: 'Readings', text: LARGE_JSON },
};

/** One value on each line, as many logs are written (JSON Lines). */
export const Lines: StoryObj<Props> = {
  args: { label: 'Log', text: LOG_LINES },
};

/** Not JSON: it says where. */
export const Mistake: StoryObj<Props> = {
  args: { label: 'Settings', text: '{\n  "name": "Shop",\n  "open": yes\n}\n' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('line 3, column 11');
  }),
};
