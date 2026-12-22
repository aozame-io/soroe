import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, mocked } from '@soroe/soroe/test';
import { delay, http, HttpResponse } from 'msw';

import { currentRole } from '../lib/session';
import { stock } from '../lib/shop';
import { StockList } from './StockList';

const meta = {
  title: 'Components/StockList',
  component: StockList,
  beforeEach: () => {
    mocked(currentRole).mockReturnValue('staff');
  },
  parameters: {
    msw: { handlers: [http.get('/api/stock', () => HttpResponse.json(stock))] },
    tryThis: {
      feature: 'Mocked requests and modules',
      steps: [
        'The component really calls fetch: Mock Service Worker answers. There is no server.',
        'Loading, Server error and Empty are the same component with another answer.',
        'As manager: the session module is replaced, so another role is signed in.',
      ],
      docs: 'writing-stories/mocking-data-and-modules/mocking-network-requests',
    },
  },
} satisfies Meta<typeof StockList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loaded: Story = {};
export const Loading: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/stock', async () => {
          await delay('infinite');
          return HttpResponse.json([]);
        }),
      ],
    },
  },
};
export const ServerError: Story = {
  parameters: {
    msw: { handlers: [http.get('/api/stock', () => new HttpResponse(null, { status: 503 }))] },
  },
};
export const Empty: Story = {
  parameters: { msw: { handlers: [http.get('/api/stock', () => HttpResponse.json([]))] } },
};
export const AsManager: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  beforeEach: () => {
    mocked(currentRole).mockReturnValue('manager');
  },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/stock', () => HttpResponse.json(stock)),
        http.post('/api/stock', () =>
          HttpResponse.json(stock.map(({ id, name, left }) => ({ id, name, left: left + 40 }))),
        ),
      ],
    },
  },
  play: async ({ canvas, step, userEvent }) => {
    await step('The meadow decaf is sold out', async () => {
      await expect(await canvas.findByText('Sold out')).toBeVisible();
    });
    await step('Restocking fills the shelves', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Restock' }));
      await expect(await canvas.findByText('64 left')).toBeVisible();
      await expect(canvas.queryByText('Sold out')).toBeNull();
    });
  },
};
