import type { Meta, StoryObj } from '@soroe/soroe';
import { reactRouterParameters, withRouter } from '@soroe/soroe/addons/react-router';
import { expect } from '@soroe/soroe/test';

import { TaskPage, type TaskData } from './TaskPage';

const task: TaskData = {
  title: 'Fix the login page',
  assignee: 'Chloé Martin',
  activity: 'Ben asked for a review',
};

const meta = {
  title: 'Pages/Task',
  component: TaskPage,
  decorators: [withRouter],
  parameters: {
    reactRouter: {
      ...reactRouterParameters({
        location: { pathParams: { taskId: '1042' } },
        routing: { path: '/tasks/:taskId', loader: () => task },
      }),
      disable: false,
    },
    tryThis: {
      feature: 'Pages that need a router',
      steps: [
        'Click Activity: the page navigates, inside the story.',
        'Open the React Router panel: the loader call and each navigation are listed.',
      ],
      docs: 'addons/bundled/react-router',
    },
  },
} satisfies Meta<typeof TaskPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Details: Story = {};
export const OpensActivity: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('link', { name: 'Activity' }));
    await expect(await canvas.findByText('Ben asked for a review')).toBeVisible();
  },
};
