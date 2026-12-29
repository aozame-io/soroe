import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, mocked } from '@soroe/soroe/test';
import { http, HttpResponse } from 'msw';

import { weeklyDone, workload } from '../lib/projects';
import { currentRole } from '../lib/session';
import { tasks } from '../lib/tasks';
import { Dashboard } from './Dashboard';
import { openMember, openPage, openTask } from './links';

const meta = {
  title: 'Pages/Dashboard',
  component: Dashboard,
  tags: ['status:ready'],
  args: {
    appName: 'Team Board',
    days: 30,
    showTeam: true,
    tasks,
    done: weeklyDone,
    onOpen: openPage,
    onOpenTask: openTask,
    onOpenMember: openMember,
  },
  argTypes: {
    days: {
      control: { type: 'inline-radio', labels: { 7: 'Last 7 days', 30: 'Last 30 days' } },
      options: [7, 30],
    },
    // The data: long lists are no use as controls
    tasks: { table: { disable: true } },
    done: { table: { disable: true } },
  },
  beforeEach: () => {
    mocked(currentRole).mockReturnValue('staff');
  },
  parameters: {
    layout: 'fullscreen',
    msw: { handlers: [http.get('/api/workload', () => HttpResponse.json(workload))] },
    tryThis: {
      feature: 'A whole page in the catalog',
      steps: [
        'Controls: rename the app, look at the last 7 days, or hide the team.',
        'Click the menu, a task or someone in the team: the story of that page opens.',
        'Sun / moon button: the catalog and the page turn dark together.',
        'Locale menu: the same page in Japanese, Chinese or Arabic.',
        'Viewport menu: the same page on a phone.',
        'The workload at the end of the page comes from a mocked server.',
        'More to try: Guide, Everything to try, at the end of the sidebar.',
      ],
      docs: 'essentials/controls',
    },
  },
} satisfies Meta<typeof Dashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoTasks: Story = { args: { tasks: [] } };
export const Phone: Story = { globals: { viewport: { value: 'phone', isRotated: false } } };
export const TurnsThePage: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('1–5 of 60')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await expect(canvas.getByText('6–10 of 60')).toBeVisible();
  },
};
