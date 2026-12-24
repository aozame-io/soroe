/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Button,
  Heading,
  MiniWindowHost,
  MiniWindowSlot,
  Stack,
  Muted,
  useMiniWindow,
  type MiniWindowHostProps,
} from '@soroe/ui/preact';

import { useEffect, useState } from '#jsx';

import { inEnglish } from './language';

/** Stands in for a video: it counts on, so it shows that nothing starts again. */
function Counting() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((was) => was + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div
      style={{
        display: 'grid',
        placeItems: 'center',
        color: '#fff',
        background: '#1d2b3a',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      Playing for {seconds} s
    </div>
  );
}

function Watch({ onLeave }: { onLeave: () => void }) {
  const mini = useMiniWindow();
  const start = (): void =>
    mini.show({ name: 'talk', title: 'Harbor talk', content: <Counting />, ratio: '16 / 9' });
  return (
    <Stack gap="m">
      <Heading level={2}>Harbor talk</Heading>
      <MiniWindowSlot name="talk">
        <Button onClick={start}>Play</Button>
      </MiniWindowSlot>
      <Button onClick={onLeave}>To the list</Button>
      <Muted>Scroll down, or go to the list: the talk goes on in the corner.</Muted>
      <div style={{ height: '900px' }} />
    </Stack>
  );
}

function Pages() {
  const [page, setPage] = useState<'watch' | 'list'>('watch');
  return page === 'watch' ? (
    <Watch onLeave={() => setPage('list')} />
  ) : (
    <Stack gap="m">
      <Heading level={2}>All talks</Heading>
      <Button onClick={() => setPage('watch')}>Harbor talk</Button>
    </Stack>
  );
}

/**
 * Keeps something playing in a corner while the person scrolls on or opens another page.
 *
 * - `MiniWindowHost` goes once around the pages, `useMiniWindow().show()` gives it what plays, and
 *   `MiniWindowSlot` marks its place on a page
 * - While half of the slot is on the screen the content sits there. Else it is in the corner, with
 *   buttons that bring it back, move it to another corner, make it larger, and close it
 * - The content is drawn once and never moved in the document, so a video does not start again
 */
const meta: Meta<MiniWindowHostProps> = {
  title: 'Components/MiniWindow',
  component: MiniWindowHost,
  subcomponents: { MiniWindowSlot },
  argTypes: { children: { control: false } },
  render: (args) => (
    <MiniWindowHost {...args}>
      <Pages />
    </MiniWindowHost>
  ),
};
export default meta;

export const Default: StoryObj<MiniWindowHostProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Play' }));
    const talk = await canvas.findByRole('region', { name: 'Harbor talk' });
    await expect(canvas.queryByRole('button', { name: 'Close' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'To the list' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Close' })).toBeVisible());
    await expect(talk).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Larger' }));
    await expect(canvas.getByRole('button', { name: 'Smaller' })).toBeVisible();
  }),
};

/** `corner` is where it starts. */
export const Corner: StoryObj<MiniWindowHostProps> = { args: { corner: 'top-start' } };
