/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  JsonViewer,
  type CommentThread,
  type JsonPlace,
  type JsonViewerProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';
import { useKept } from './sampleComments';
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

const THREADS: CommentThread<JsonPlace>[] = [
  {
    id: 'price',
    place: {
      path: '$.items[0].price',
      quote: { text: '3.20', before: 'name: "Paper filters"\tcount: 1\t' },
    },
    entries: [
      {
        id: 'price-1',
        name: 'Ada Lovelace',
        date: '2026-12-22T10:00:00Z',
        text: 'This was 3.00 in the shop.',
      },
    ],
  },
  {
    id: 'phone',
    place: {
      path: '$.customer.phone',
      quote: { text: 'null', before: 'email: "aoi@example.com"\t' },
    },
    entries: [
      {
        id: 'phone-1',
        name: 'Grace Hopper',
        date: '2026-12-23T09:30:00Z',
        text: 'We need a number for the delivery.',
      },
    ],
  },
];

function Commented(props: Props) {
  return <JsonViewer {...props} comments={useKept(THREADS)} />;
}

/**
 * With `comments`, values can be commented on: choose one and press `Comment` below the tree. In a newer file a
 * value is looked for again under the same key, beside the same neighbours.
 */
export const WithComments: StoryObj<Props> = {
  render: (args) => <Commented {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '2 open comments' }));
    const list = canvas.getByRole('region', { name: 'Comments' });
    await userEvent.click(await canvas.findByText('This was 3.00 in the shop.'));
    await expect(list).toHaveTextContent('$.items[1].price');
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /^Comment by Ada Lovelace/u })).toBeVisible(),
    );
  }),
};
