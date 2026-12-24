/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { DropZone, Stack, UploadList, type Upload, type UploadListProps } from '@soroe/ui/preact';

import { useEffect, useState } from '#jsx';

import { inEnglish } from './language';

/**
 * The files that were chosen, below a `DropZone` or a `FileField`.
 *
 * - `busy` with a `progress` from 0 to 1 shows a bar. Without a `progress`, a ring turns
 * - `error` says why a file did not arrive. With `onRetry` it gets a button that sends it again
 * - `done` puts a check on a file that arrived. Leave it out while a file is only chosen
 * - `onCancel` stops a file on its way, `onRemove` takes one off the list
 * - What arrived and what failed is said to screen readers once. It sends nothing: the app does
 */
const meta: Meta<UploadListProps> = {
  title: 'Components/UploadList',
  component: UploadList,
  args: { label: 'Attachments' },
};
export default meta;

const FILES: Upload[] = [
  { id: 'plan', name: 'plan.pdf', detail: '2.4 MB', busy: true, progress: 0.4 },
  { id: 'notes', name: 'notes.txt', detail: '3 KB', busy: true },
  { id: 'photo', name: 'photo.png', error: 'The connection was lost.' },
  { id: 'budget', name: 'budget.xlsx', detail: '48 KB', done: true },
];

function Kept({ items: first, ...props }: UploadListProps) {
  const [items, setItems] = useState(first);
  const change = (id: string, next: Partial<Upload>): void =>
    setItems((all) => all.map((item) => (item.id === id ? { ...item, ...next } : item)));
  const remove = ({ id }: Upload): void => setItems((all) => all.filter((item) => item.id !== id));
  return (
    <UploadList
      {...props}
      items={items}
      onCancel={remove}
      onRemove={remove}
      onRetry={({ id }) => change(id, { busy: true, error: undefined })}
    />
  );
}

/** One on its way with a known size, one without, one that failed and one that arrived. */
export const Default: StoryObj<UploadListProps> = {
  render: (args) => <Kept {...args} items={FILES} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Uploading plan.pdf' })).toBeVisible();
    await expect(canvas.getByText('Uploaded')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Try again, photo.png' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Cancel the upload of photo.png' })).toHaveFocus(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Remove budget.xlsx' }));
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
  }),
};

function Sending({ label }: { label: string }) {
  const [items, setItems] = useState<Upload[]>([]);
  const isSending = items.some(({ busy }) => busy === true);
  // Stands in for the app: each file comes a little further
  useEffect(() => {
    if (!isSending) return undefined;
    const timer = setInterval(() => {
      setItems((all) =>
        all.map((item) => {
          const progress = Math.min(1, (item.progress ?? 0) + 0.25);
          return item.busy === true
            ? { ...item, progress, busy: progress < 1, done: progress === 1 }
            : item;
        }),
      );
    }, 150);
    return () => clearInterval(timer);
  }, [isSending]);
  const remove = ({ id }: Upload): void => setItems((all) => all.filter((item) => item.id !== id));
  return (
    <Stack gap="l">
      <DropZone
        title="Drop files here, or choose them"
        multiple
        onFiles={(files) =>
          setItems((all) => [
            ...all,
            ...files.map(({ name }, at) => ({
              id: `${String(all.length + at)} ${name}`,
              name,
              busy: true,
              progress: 0,
            })),
          ])
        }
      />
      <UploadList label={label} items={items} onCancel={remove} onRemove={remove} />
    </Stack>
  );
}

/** With a `DropZone`: more files can be added while the first ones are on their way. */
export const WithDropZone: StoryObj<UploadListProps> = {
  render: ({ label }) => <Sending label={label} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByLabelText('Drop files here, or choose them', { selector: 'input' });
    await userEvent.upload(field, new File(['x'], 'plan.pdf'));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('plan.pdf uploaded'));
    await expect(canvas.getByRole('button', { name: 'Remove plan.pdf' })).toBeVisible();
  }),
};
