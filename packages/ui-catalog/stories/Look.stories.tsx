/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  Button,
  Choice,
  DateField,
  NumberField,
  Pagination,
  Progress,
  SearchField,
  SegmentedControl,
  Select,
  Slider,
  Stack,
  Switch,
  Tabs,
  TextField,
  UiProvider,
  type Look,
  type TokenColor,
  type Tokens,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

type Args = { size: 's' | 'm' | 'l'; accent: TokenColor };

/**
 * 見た目は 2 つの所で変えられます。どちらも CSS の変数だけで効くので、変えても部品は描き直しません。
 *
 * - アプリ全体は `UiProvider` の `tokens`。色・角の丸み・文字と部品の大きさ・フォント。ライトとダークで別の色にできる
 * - 部品 1 つは `size` と `accent`。色の上の文字は、読めるほうの黒か白になる
 */
const meta: Meta<Args> = {
  title: '見本/見た目を変える',
  args: { size: 'm', accent: '#0f7b4d' },
  argTypes: {
    size: { control: 'inline-radio', options: ['s', 'm', 'l'] },
    accent: { control: 'color' },
  },
};
export default meta;

const nothing = (): void => undefined;
const VIEWS = [
  { id: 'day', title: 'Day' },
  { id: 'week', title: 'Week' },
] as const;

/** One of many controls, all with the same look. */
function Controls({ size, accent }: Look) {
  const look = { size, accent };
  return (
    <Stack>
      <Stack row>
        <Button {...look} tone="primary">
          Save
        </Button>
        <Button {...look}>Cancel</Button>
        <SegmentedControl {...look} label="View" items={VIEWS} selected="day" onSelect={nothing} />
        <Switch {...look} checked onChange={nothing}>
          Notify me
        </Switch>
        <Choice {...look} type="checkbox" checked>
          Every week
        </Choice>
      </Stack>
      <TextField {...look} aria-label="Name" value="Aiko" onInput={nothing} />
      <Select {...look} aria-label="Country">
        <option>Japan</option>
      </Select>
      <SearchField {...look} aria-label="Search" />
      <NumberField {...look} aria-label="Seats" value={4} onInput={nothing} />
      <DateField {...look} aria-label="Start" value="2026-12-22" onChange={nothing} />
      <Slider {...look} aria-label="Volume" value={60} onChange={nothing} />
      <Progress accent={accent} label="Upload" value={3} max={5} />
      <Tabs accent={accent} label="Pages" items={VIEWS} selected="week" onSelect={nothing} />
      <Pagination {...look} label="Results" page={2} count={5} href={(page) => `#page-${page}`} />
    </Stack>
  );
}

export const OneComponent: StoryObj<Args> = { render: (args) => <Controls {...args} /> };
export const Small: StoryObj<Args> = { ...OneComponent, args: { size: 's' } };
export const Large: StoryObj<Args> = {
  ...OneComponent,
  args: { size: 'l' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Save' })).toHaveStyle({ minHeight: '40px' });
  }),
};

/** 明るい色では、上の文字が黒になります。 */
export const LightAccent: StoryObj<Args> = { ...OneComponent, args: { accent: '#ffc800' } };

const OWN: Tokens = {
  accent: { light: '#b3261e', dark: '#ffb4ab' },
  radius: 12,
  controlHeight: 36,
  fontSize: 16,
};
export const WholeApp: StoryObj<Args> = {
  render: () => (
    <UiProvider tokens={OWN}>
      <Controls />
    </UiProvider>
  ),
};
