/** @jsxImportSource #jsx */
import { CheckIcon, WarningIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Timeline, TimelineItem, type TimelineProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * What happened, one thing after the other, along a line.
 *
 * - It is an ordered list: screen readers say how many things there are and where each one is
 * - `tone` and `icon` are for the eye. The `title` says the same in words
 * - `time` is text: a date, or a `RelativeTime`
 * - For the steps of a task that somebody is doing now, use `Steps`
 */
const meta: Meta<TimelineProps> = {
  title: 'Components/Timeline',
  component: Timeline,
  subcomponents: { TimelineItem },
  args: { label: 'History of the order' },
  argTypes: { children: { control: false } },
};
export default meta;

export const Default: StoryObj<TimelineProps> = {
  render: ({ label }) => (
    <Timeline label={label}>
      <TimelineItem title="Order received" time="Dec 20, 9:12" />
      <TimelineItem title="Paid" time="Dec 20, 9:13">
        By card ending in 4242.
      </TimelineItem>
      <TimelineItem title="Sent" time="Dec 21, 16:40" tone="accent" />
    </Timeline>
  ),
  play: inEnglish(async ({ canvas }) => {
    const list = canvas.getByRole('list', { name: 'History of the order' });
    await expect(list.querySelectorAll('li')).toHaveLength(3);
  }),
};
/** An icon in the dot and a tone, for things of different kinds. */
export const WithIcons: StoryObj<TimelineProps> = {
  render: ({ label }) => (
    <Timeline label={label}>
      <TimelineItem title="Build passed" time="2 minutes" icon={<CheckIcon />} tone="success" />
      <TimelineItem title="Tests failed" time="5 minutes" icon={<WarningIcon />} tone="danger">
        3 of 240 tests failed in Button.stories.tsx.
      </TimelineItem>
      <TimelineItem title="Deploy skipped" />
    </Timeline>
  ),
  play: async ({ canvas }) => {
    // Beside the first line of the title, where the line of the timeline starts, however much is below it
    const fromTop = canvas.getAllByRole('listitem').map((item) => {
      const dot = item.querySelector('[aria-hidden="true"]');
      return (dot?.getBoundingClientRect().top ?? Number.NaN) - item.getBoundingClientRect().top;
    });
    await expect(fromTop.slice(0, 2)).toEqual([0, 0]);
  },
};
