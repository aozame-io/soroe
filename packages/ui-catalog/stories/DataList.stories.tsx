/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  Avatar,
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
 * 1 つのものについての、項目と値です。同じ種類のものをいくつもくらべるなら `Table`。
 *
 * - `Avatar`: 隣に名前が書いてあるときは `isNamed`。同じ名前を 2 回読まずに済む
 * - `CopyButton`: 写したことを、言葉でも出して読み上げる
 * - `CodeBlock`: 横に長いと、キーボードでスクロールできる。`label` に何のコードかを書く
 * - `Grid`: 同じ幅の列に並べる。列の数は、入るだけ
 */
const meta: Meta<DataListProps> = {
  title: '部品/DataList',
  component: DataList,
  subcomponents: { Avatar, Code, CodeBlock, CopyButton, Grid, Separator, VisuallyHidden },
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
