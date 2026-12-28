import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { projects } from '../lib/projects';
import { ProjectCard } from './ProjectCard';

const [website, mobile, onboarding, search] = projects;
if (!website || !mobile || !onboarding || !search) throw new Error('four projects are needed');

const meta = {
  title: 'Components/ProjectCard',
  component: ProjectCard,
  tags: ['status:review'],
  args: { project: website, onPin: fn() },
  parameters: {
    tryThis: {
      feature: 'Objects as controls, and generated docs',
      steps: [
        'Controls: edit the project as a tree, for example its phase or color. The pencil shows it as JSON.',
        'Press I, then hover the card: fonts, colors and contrast of each element.',
        'Docs, above the stories: the page is made from the types and comments in the code.',
        'Code: the source of the story you see, with your values in it.',
      ],
      docs: 'writing-docs/autodocs',
    },
  },
} satisfies Meta<typeof ProjectCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Archived: Story = { args: { project: search } };
export const InJapanese: Story = { args: { project: onboarding }, globals: { locale: 'ja' } };
export const RightToLeft: Story = { args: { project: mobile }, globals: { locale: 'ar' } };
export const PinsTheProject: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onPin).toHaveBeenCalledWith('website');
  },
};
