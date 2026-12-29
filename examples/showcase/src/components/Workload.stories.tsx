import { Card } from '@najimu/ui/react';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, mocked } from '@soroe/soroe/test';
import { delay, http, HttpResponse } from 'msw';

import { workload } from '../lib/projects';
import { currentRole } from '../lib/session';
import { Workload } from './Workload';

const meta = {
  title: 'Components/Workload',
  component: Workload,
  decorators: [
    (Story) => (
      <Card style={{ width: 360 }}>
        <Story />
      </Card>
    ),
  ],
  beforeEach: () => {
    mocked(currentRole).mockReturnValue('staff');
  },
  parameters: {
    msw: { handlers: [http.get('/api/workload', () => HttpResponse.json(workload))] },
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
} satisfies Meta<typeof Workload>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loaded: Story = {};
export const Loading: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/workload', async () => {
          await delay('infinite');
          return HttpResponse.json([]);
        }),
      ],
    },
  },
};
export const ServerError: Story = {
  parameters: {
    msw: { handlers: [http.get('/api/workload', () => new HttpResponse(null, { status: 503 }))] },
  },
};
export const Empty: Story = {
  parameters: { msw: { handlers: [http.get('/api/workload', () => HttpResponse.json([]))] } },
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
        http.get('/api/workload', () => HttpResponse.json(workload)),
        http.post('/api/workload', () =>
          HttpResponse.json(workload.map(({ id, name, left }) => ({ id, name, left: left + 8 }))),
        ),
      ],
    },
  },
  play: async ({ canvas, step, userEvent }) => {
    await step('Daniel has no time left', async () => {
      await expect(await canvas.findByText('Fully booked')).toBeVisible();
    });
    await step('Sharing the work gives everyone some time', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Share the work' }));
      await expect(await canvas.findByText('20 h free')).toBeVisible();
      await expect(canvas.queryByText('Fully booked')).toBeNull();
    });
  },
};
