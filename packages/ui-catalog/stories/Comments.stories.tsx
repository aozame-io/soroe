/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  CommentArea,
  CommentOffer,
  CommentPin,
  CommentToggle,
  useComments,
  type CommentAreaProps,
  type CommentPlace,
  type Comments,
  type CommentThread,
} from '@soroe/ui/preact';

import { inEnglish } from './language';
import { HOUSES } from './pictures';
import { useKept } from './sampleComments';

/** A place on a picture: from the left and the top, as parts of it. */
type Point = CommentPlace & { x: number; y: number };

const THREADS: CommentThread<Point>[] = [
  {
    id: 'roof',
    place: { x: 0.5, y: 0.3 },
    entries: [
      {
        id: 'roof-1',
        name: 'Ada Lovelace',
        date: '2026-12-22T10:00:00Z',
        text: 'Could this roof be a little darker?',
      },
      {
        id: 'roof-2',
        name: 'Aoi Tanaka',
        mine: true,
        date: '2026-12-23T08:00:00Z',
        text: 'Yes, I will try it.',
      },
    ],
  },
  {
    id: 'door',
    place: { x: 0.22, y: 0.72 },
    entries: [
      {
        id: 'door-1',
        name: 'Grace Hopper',
        date: '2026-12-23T09:30:00Z',
        text: 'The door looks too narrow to me.',
      },
    ],
  },
];

type Click = { clientX: number; clientY: number; currentTarget: unknown };

/** A small viewer for a picture: all that a viewer has to bring is the places and the marks. */
function PictureViewer({ comments }: { comments: Comments<Point> }) {
  const state = useComments<Point>();
  const press = ({ clientX, clientY, currentTarget }: Click): void => {
    if (!state.isPicking || !(currentTarget instanceof Element)) return;
    const box = currentTarget.getBoundingClientRect();
    state.start({
      x: (clientX - box.left) / box.width,
      y: (clientY - box.top) / box.height,
    });
  };
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '460px',
        border: '1px solid var(--soroe-border)',
      }}
    >
      <div style={{ borderBottom: '1px solid var(--soroe-border)', textAlign: 'end' }}>
        <CommentToggle comments={comments} state={state} />
      </div>
      <CommentArea
        comments={comments}
        state={state}
        placeLabel={({ x, y }) => `${Math.round(x * 100)}% × ${Math.round(y * 100)}%`}
        orderOf={({ place }) => place.y}
        onShow={() => undefined}
        onNew={() => state.pick(true)}
        pickHint="Press the place to comment on."
        whole={{ label: 'Comment on the middle', place: { x: 0.5, y: 0.5 } }}
      >
        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- pointing at a picture; the button beside the hint is the way for the keyboard */}
        <div style={{ position: 'relative', margin: 'auto', maxWidth: '640px' }} onClick={press}>
          <img src={HOUSES} alt="Three houses" style={{ display: 'block', width: '100%' }} />
          {comments.threads
            .filter((thread) => thread.resolved !== true || thread.id === state.selected)
            .map((thread) => (
              <CommentPin
                key={thread.id}
                thread={thread}
                state={state}
                at={{ left: `${thread.place.x * 100}%`, top: `${thread.place.y * 100}%` }}
              />
            ))}
        </div>
      </CommentArea>
    </div>
  );
}

type Args = Pick<CommentAreaProps<Point>, 'comments'>;

function Kept({ threads }: { threads: readonly CommentThread<Point>[] }) {
  return <PictureViewer comments={useKept(threads)} />;
}

/**
 * Comments on a file, for viewers of any kind: marks in the file, and a list with replies at its side.
 *
 * - `PdfViewer` has them built in: give it `comments`. This is for a viewer of your own
 * - `useComments` keeps what is chosen and what is being written. `CommentArea` goes around the file and
 *   draws the list, `CommentToggle` shows it, `CommentPin` marks a place, and `CommentOffer` stands beside
 *   selected text
 * - The app keeps the comments. Each function of `comments` may return a promise: the button waits for it, and
 *   a failure leaves the text in the field
 * - Without `onAdd`, `onReply` and the rest, the comments can only be read
 */
const meta: Meta<Args> = {
  title: 'Components/Comments',
  component: CommentArea,
  subcomponents: { CommentPin, CommentToggle, CommentOffer },
  argTypes: { comments: { control: false } },
  render: () => <Kept threads={THREADS} />,
};
export default meta;

type Story = StoryObj<Args>;

/** Pins on a picture. A press on one shows it in the list. */
export const OnAPicture: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', {
        name: 'Comment by Grace Hopper: The door looks too narrow to me.',
      }),
    );
    const list = await canvas.findByRole('region', { name: 'Comments' });
    await expect(list).toBeVisible();
    await userEvent.type(await canvas.findByRole('textbox', { name: 'Reply' }), 'It is 90 cm.');
    await userEvent.click(canvas.getByRole('button', { name: 'Reply' }));
    await waitFor(() => expect(list).toHaveTextContent('It is 90 cm.'));
  }),
};

/** The plus asks for a place first: a press on the picture, or the button in the hint for the keyboard. */
export const NewComment: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '2 open comments' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Add a comment' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Comment on the middle' }));
    const field = await canvas.findByRole('textbox', { name: 'New comment' });
    await waitFor(() => expect(field).toHaveFocus());
  }),
};

/** With `threads` alone, the comments can be read and nothing can be added. */
export const OnlyToRead: Story = {
  render: () => <PictureViewer comments={{ threads: THREADS }} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '2 open comments' }));
    await expect(canvas.queryByRole('button', { name: 'Add a comment' })).toBeNull();
  }),
};

/** Beside text that was just selected in the file. */
export const BesideSelectedText: Story = {
  render: () => (
    <div style={{ position: 'relative', height: '80px' }}>
      <CommentOffer at={{ left: '20px', top: '20px' }} onPress={() => undefined} />
    </div>
  ),
};
