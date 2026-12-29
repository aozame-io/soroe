import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { NewProject } from './NewProject';

const meta = {
  title: 'Pages/NewProject',
  component: NewProject,
  args: { onCreate: fn() },
  parameters: {
    tryThis: {
      feature: 'Interaction tests',
      steps: [
        'Open Interactions: every click and check of the play function is listed, in steps.',
        'Step back and forward through them and watch the form change.',
        'Run it again with the rerun button. `soroe test` runs the same in CI.',
        'Turn off "Run when a story opens" in the panel: stories then wait until you press Run.',
        'Rendering in the toolbar: ask for reduced motion, more contrast or print styles.',
        'The number at the right of the toolbar is the render time. A catalog turns it on in its settings.',
      ],
      docs: 'writing-tests/interaction-testing',
    },
  },
} satisfies Meta<typeof NewProject>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WrongEmail: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Project name'), 'Summer event');
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await userEvent.type(canvas.getByLabelText('Email'), 'ada');
    await userEvent.click(canvas.getByRole('button', { name: 'Create project' }));
    await expect(canvas.getByLabelText('Email')).toHaveAccessibleDescription(
      'Enter an email address',
    );
  },
};

export const FromNameToInvite: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ args, canvas, step, userEvent }) => {
    await step('Basics', async () => {
      await userEvent.type(canvas.getByLabelText('Project name'), 'Summer event');
      await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    });
    await step('Invite', async () => {
      await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
      await userEvent.click(canvas.getByRole('button', { name: 'Create project' }));
    });
    await step('The project is created', async () => {
      await expect(args.onCreate).toHaveBeenCalledWith({
        name: 'Summer event',
        email: 'ada@example.com',
      });
      await expect(canvas.getByRole('heading')).toHaveTextContent('Your project is ready.');
    });
  },
};
