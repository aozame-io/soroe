/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  Avatar,
  AvatarGroup,
  Badge,
  Card,
  Code,
  CodeBlock,
  CopyButton,
  DataList,
  Grid,
  Separator,
  Stack,
  VisuallyHidden,
  type DataListProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * Names and values of one thing. To compare many of the same kind, use `Table`.
 *
 * - `Avatar`: with the name written beside it, set `isNamed`, so that the name is not read twice.
 *   A picture that cannot be loaded becomes the letters. `square` is for a team or a project
 * - `AvatarGroup`: several people in little room. Past `max`, the rest is a number
 * - `CopyButton`: says that it copied, in words and to screen readers
 * - `CodeBlock`: long lines can be scrolled with the keyboard. Say in `label` what the code is
 * - `Grid`: columns of equal width, as many as fit
 */
const meta: Meta<DataListProps> = {
  title: 'Components/DataList',
  component: DataList,
  subcomponents: {
    Avatar,
    AvatarGroup,
    Code,
    CodeBlock,
    CopyButton,
    Grid,
    Separator,
    VisuallyHidden,
  },
  args: {
    items: [
      { name: 'Owner', value: 'Ada Lovelace' },
      { name: 'State', value: <Badge tone="success">Ready</Badge> },
      { name: 'Command', value: <Code>bun install</Code> },
    ],
  },
  argTypes: { items: { control: false } },
};
export default meta;

export const Default: StoryObj<DataListProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getAllByRole('definition')).toHaveLength(3);
  }),
};
export const People: StoryObj<DataListProps> = {
  render: () => (
    <Stack>
      <Stack row gap="m">
        <Avatar name="Ada Lovelace" isNamed />
        Ada Lovelace
      </Stack>
      <Separator />
      <Stack row gap="m">
        <Avatar name="Grace" size="l" />
        <Avatar name="Alan Turing" />
        <VisuallyHidden>2 people</VisuallyHidden>
      </Stack>
    </Stack>
  ),
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getAllByRole('img')).toHaveLength(2);
    await expect(canvas.getByRole('img', { name: 'Alan Turing' })).toHaveTextContent('AT');
  }),
};
const TEAM = [
  { name: 'Ada Lovelace' },
  { name: 'Grace Hopper' },
  { name: 'Alan Turing' },
  { name: 'Katherine Johnson' },
  { name: 'Linus Torvalds' },
  { name: 'Margaret Hamilton' },
];
/** Three sizes, a `square` one for a team, and a group that shows 4 of its 6 people. */
export const Groups: StoryObj<DataListProps> = {
  render: () => (
    <Stack>
      <Stack row gap="m">
        <Avatar name="Ada Lovelace" size="s" />
        <Avatar name="Ada Lovelace" />
        <Avatar name="Ada Lovelace" size="l" />
        <Avatar name="Design team" square />
      </Stack>
      <AvatarGroup label="Members" people={TEAM} />
    </Stack>
  ),
  play: inEnglish(async ({ canvas }) => {
    const group = canvas.getByRole('group', { name: 'Members' });
    await expect(group.querySelectorAll('[role="img"]')).toHaveLength(5);
    await expect(canvas.getByRole('img', { name: '2 more' })).toHaveTextContent('+2');
  }),
};
export const Snippet: StoryObj<DataListProps> = {
  render: () => (
    <Stack>
      <CodeBlock label="How to install">{'bun install\nbun run build --watch --minify'}</CodeBlock>
      <CopyButton text="bun install" />
    </Stack>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Copy' }));
    await expect(await canvas.findByText('Copied')).toBeVisible();
  }),
};
export const InColumns: StoryObj<DataListProps> = {
  render: () => (
    <Grid column="s">
      {['One', 'Two', 'Three'].map((title) => (
        <Card key={title}>{title}</Card>
      ))}
    </Grid>
  ),
};
