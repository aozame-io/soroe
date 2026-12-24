/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Button,
  DownloadList,
  DownloadStatus,
  Stack,
  useDownloads,
  type Download,
  type DownloadListProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * What is being downloaded, and how far it is.
 *
 * - `useDownloads` fetches the files, saves them, and gives the `items`, `onCancel`, `onRetry` and `onRemove`
 * - When the server does not say the size, a ring turns, and the detail counts what has come
 * - `done` puts a check on a file that arrived. `useDownloads` sets it
 * - `DownloadStatus` shows one download in a narrow place, such as a bar of buttons
 * - For a file of several hundred megabytes, use a link: the browser has its own bar for it
 */
const meta: Meta<DownloadListProps> = {
  title: 'Components/DownloadList',
  component: DownloadList,
  subcomponents: { DownloadStatus },
  args: { label: 'Downloads' },
};
export default meta;

const FILES: Download[] = [
  { id: 'photos', name: 'photos.zip', detail: '48 MB', busy: true, progress: 0.6 },
  { id: 'report', name: 'report.pdf', detail: '1.2 MB', busy: true },
  { id: 'budget', name: 'budget.xlsx', error: 'The connection was lost.' },
  { id: 'notes', name: 'notes.txt', detail: '3 kB', done: true },
];

function Kept({ items: first, ...props }: DownloadListProps) {
  const [items, setItems] = useState(first);
  const remove = ({ id }: Download): void =>
    setItems((all) => all.filter((item) => item.id !== id));
  const retry = ({ id, name }: Download): void =>
    setItems((all) => all.map((item) => (item.id === id ? { id, name, busy: true } : item)));
  return (
    <DownloadList {...props} items={items} onCancel={remove} onRemove={remove} onRetry={retry} />
  );
}

/** One with a known size, one without, one that failed and one that arrived. */
export const Default: StoryObj<DownloadListProps> = {
  render: (args) => <Kept {...args} items={FILES} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Downloading photos.zip' })).toBeVisible();
    await expect(canvas.getByText('Downloaded')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Try again, budget.xlsx' }));
    await waitFor(() =>
      expect(
        canvas.getByRole('button', { name: 'Cancel the download of budget.xlsx' }),
      ).toHaveFocus(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Remove notes.txt' }));
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
  }),
};

const PIECE = new Uint8Array(200_000);
const PIECES = 10;

/** Stands in for a server that sends 2 MB, a piece at a time. */
function slowly(signal: AbortSignal): Promise<Response> {
  let sent = 0;
  const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
    async pull(controller) {
      await new Promise((resolve) => {
        setTimeout(resolve, 120);
      });
      if (signal.aborted) {
        controller.error(signal.reason);
        return;
      }
      controller.enqueue(PIECE);
      sent += 1;
      if (sent === PIECES) controller.close();
    },
  });
  const size = String(PIECE.byteLength * PIECES);
  return Promise.resolve(new Response(body, { headers: { 'content-length': size } }));
}

function Fetching({ label }: { label: string }) {
  // The story saves nothing. Leave `onArrive` out, and the browser saves the file
  const { items, start, cancel, retry, remove } = useDownloads({ onArrive: () => undefined });
  return (
    <Stack gap="l">
      <Button onClick={() => start(slowly, `photos-${String(items.length + 1)}.zip`)}>
        Download
      </Button>
      <DownloadList
        label={label}
        items={items}
        onCancel={cancel}
        onRetry={retry}
        onRemove={remove}
      />
    </Stack>
  );
}

/** `useDownloads` with an answer that comes piece by piece. */
export const WithUseDownloads: StoryObj<DownloadListProps> = {
  render: ({ label }) => <Fetching label={label} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Download' });
    await userEvent.click(button);
    await canvas.findByRole('progressbar', { name: 'Downloading photos-1.zip' });
    await userEvent.click(
      canvas.getByRole('button', { name: 'Cancel the download of photos-1.zip' }),
    );
    await waitFor(() => expect(canvas.queryByRole('listitem')).toBeNull());
    await userEvent.click(button);
    await waitFor(
      () => expect(canvas.getByRole('status')).toHaveTextContent('photos-1.zip downloaded'),
      { timeout: 5000 },
    );
    await expect(canvas.getByText('Downloaded')).toBeVisible();
  }),
};

/** `DownloadStatus` in a narrow place. */
export const OneInANarrowPlace: StoryObj<DownloadListProps> = {
  render: () => (
    <div style={{ width: '260px' }}>
      <Stack gap="l">
        {FILES.map((item) => (
          <DownloadStatus
            key={item.id}
            item={item}
            onCancel={() => undefined}
            onRetry={() => undefined}
            onRemove={() => undefined}
          />
        ))}
      </Stack>
    </div>
  ),
};
