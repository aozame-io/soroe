import type { Meta, StoryObj } from '@soroe/soroe';
import { reactRouterParameters, withRouter } from '@soroe/soroe/addons/react-router';
import { expect } from '@soroe/soroe/test';

import { taskNumber, tasks } from '../lib/tasks';
import { openPage } from './links';
import { TaskPage } from './TaskPage';

/** Kept, so that the router starts again only when the task changes */
const locations = tasks.map(({ id }) => ({ pathParams: { taskId: taskNumber(id) } }));

const router = {
  ...reactRouterParameters({
    routing: {
      path: '/tasks/:taskId',
      loader: ({ params }) => tasks.find(({ id }) => taskNumber(id) === params['taskId']),
    },
  }),
  disable: false,
};

const meta = {
  title: 'Pages/Task',
  component: TaskPage,
  args: { onOpen: openPage },
  decorators: [
    // The task that was clicked on another page (src/pages/links.ts), or the newest one
    (Story, context) => {
      const { globals, parameters } = context;
      const location =
        locations.find(({ pathParams }) => pathParams.taskId === String(globals['task'])) ??
        locations[0];
      const reactRouter = { ...router, location };
      return withRouter(Story, { ...context, parameters: { ...parameters, reactRouter } });
    },
  ],
  parameters: {
    layout: 'fullscreen',
    reactRouter: router,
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
  // The test looks for English words, and for one task
  globals: { locale: 'en', task: '1420' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('link', { name: 'Activity' }));
    await expect(await canvas.findByText('Aiko Tanaka asked for a review')).toBeVisible();
  },
};
export const AnotherTask: Story = {
  globals: { locale: 'en', task: '1417' },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading', { name: 'Redraw the icons' })).toBeVisible();
    await expect(canvas.getByText('#1417')).toBeVisible();
    await expect(canvas.getByText('Eva Novak')).toBeVisible();
  },
};
