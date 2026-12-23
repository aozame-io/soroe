/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Button, Card, Heading, Muted, Stack, type StackProps } from '@soroe/ui/preact';

/**
 * Arranging and grouping.
 *
 * - `Stack`: equal gaps, down or across. Components have no outer margins of their own
 * - `Card`: a frame around one group. No `Card` in a `Card`
 * - `Heading`: choose `level` by the depth in the page, not by the size
 */
const meta: Meta<StackProps> = {
  title: 'Components/Layout',
  component: Stack,
  subcomponents: { Card, Heading },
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
export const Headings: StoryObj<StackProps> = {
  render: () => (
    <Stack>
      <Heading level={1}>The page</Heading>
      <Heading level={2}>A part of it</Heading>
      <Heading level={3}>A part of the part</Heading>
    </Stack>
  ),
};
