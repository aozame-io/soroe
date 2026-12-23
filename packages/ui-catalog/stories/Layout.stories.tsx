/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  AspectRatio,
  Badge,
  Button,
  Card,
  Heading,
  Muted,
  Stack,
  type StackProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * Arranging and grouping.
 *
 * - `Stack`: equal gaps, down or across. Components have no outer margins of their own
 * - `Card`: a frame around one group. No `Card` in a `Card`. `title`, `actions` and `footer` put
 *   its usual parts in their places
 * - `AspectRatio`: keeps the shape of a picture or a video, so that the page does not jump when it
 *   arrives
 * - `Heading`: choose `level` by the depth in the page, not by the size
 */
const meta: Meta<StackProps> = {
  title: 'Components/Layout',
  component: Stack,
  subcomponents: { Card, Heading, AspectRatio },
  args: { row: true, gap: 'm', align: 'start' },
  argTypes: {
    gap: { options: ['s', 'm', 'l', 'xl'], control: 'inline-radio' },
    align: { options: ['start', 'between', 'end'], control: 'inline-radio' },
    children: { control: false },
  },
};
export default meta;

export const Row: StoryObj<StackProps> = {
  render: ({ row = false, gap = 'l', align = 'start' }) => (
    <Stack row={row} gap={gap} align={align}>
      <Button>Back</Button>
      <Button>Skip</Button>
      <Button tone="primary">Next</Button>
    </Stack>
  ),
};
export const Cards: StoryObj<StackProps> = {
  render: () => (
    <Stack>
      <Card>
        <Stack gap="s">
          <Heading level={2}>Members</Heading>
          <Muted>3 people can edit this.</Muted>
        </Stack>
      </Card>
      <Card>
        <Stack gap="s">
          <Heading level={2}>History</Heading>
          <Muted>Nothing has changed yet.</Muted>
        </Stack>
      </Card>
    </Stack>
  ),
};
/** The title, what can be done with it at the end of its line, and below a line what goes on. */
export const CardParts: StoryObj<StackProps> = {
  render: () => (
    <Card
      title="Members"
      level={2}
      actions={
        <>
          <Badge>3</Badge>
          <Button size="s">Invite…</Button>
        </>
      }
      footer="Changed 2 days ago"
      style={{ maxWidth: '360px' }}
    >
      Everyone here can edit this project.
    </Card>
  ),
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Members' })).toBeVisible();
  }),
};
/** The box is 16 by 9 at any width. What is in it fills it and is cut at the edges. */
export const Ratio: StoryObj<StackProps> = {
  render: () => (
    <div style={{ maxWidth: '320px' }}>
      <AspectRatio ratio={16 / 9}>
        <svg viewBox="0 0 40 40" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hills">
          <rect width="40" height="40" fill="#bcd7f5" />
          <circle cx="30" cy="12" r="4" fill="#fff3c4" />
          <path d="M0 30 Q10 16 20 28 T40 24 V40 H0Z" fill="#3f8f6b" />
        </svg>
      </AspectRatio>
    </div>
  ),
};
export const Headings: StoryObj<StackProps> = {
  render: () => (
    <Stack>
      <Heading level={1}>The page</Heading>
      <Heading level={2}>A part of it</Heading>
      <Heading level={3}>A part of the part</Heading>
    </Stack>
  ),
};
