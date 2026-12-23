/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Button, Card, Heading, Muted, Stack, type StackProps } from '@soroe/ui/preact';

/**
 * 並べ方と、まとまりです。
 *
 * - `Stack`: 縦か横に等しく空ける。部品の側には外の余白を付けない
 * - `Card`: 1 つのまとまりを囲む。`Card` の中に `Card` を入れない
 * - `Heading`: 見出し。大きさではなく、ページの中の深さで `level` を選ぶ
 */
const meta: Meta<StackProps> = {
  title: '部品/Layout',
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
