import type { Meta, StoryObj } from '@soroe/soroe';

import { tasks, team } from '../lib/tasks';
import { openPage, openTask } from './links';
import { MemberPage } from './MemberPage';

const [aiko, ben, chloe, daniel, eva] = team;

const meta = {
  title: 'Pages/Member',
  component: MemberPage,
  tags: ['status:ready'],
  args: { member: aiko, tasks, onOpen: openPage, onOpenTask: openTask },
  // The data: long lists are no use as controls
  argTypes: { tasks: { table: { disable: true } } },
  parameters: {
    layout: 'fullscreen',
    tryThis: {
      feature: 'Links between stories',
      steps: ['Click the menu of the page: each page is a story, and the stories open each other.'],
      docs: 'addons/bundled/links',
    },
  },
} satisfies Meta<typeof MemberPage>;

export default meta;
type Story = StoryObj<typeof meta>;

// One story for each person: the dashboard's team opens them by name (src/pages/links.ts)
export const AikoTanaka: Story = {};
export const BenCarter: Story = { args: { member: ben } };
export const ChloeMartin: Story = { name: 'Chloé Martin', args: { member: chloe } };
export const DanielKim: Story = { args: { member: daniel } };
export const EvaNovak: Story = { args: { member: eva } };
