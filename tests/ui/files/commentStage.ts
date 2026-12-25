/** What the tests of the comments share: a small viewer with three threads, and its parts by name. */
import { mock } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, draw, named, one } from '../../stage';

setupDom();
export const ui = await import('../../../packages/ui/jsx/index');

export type Line = { line: number; quote?: { text: string } };
export type Comments = Parameters<typeof ui.CommentArea<Line>>[0]['comments'] & object;
export type Thread = Comments['threads'][number];
type State = ReturnType<typeof ui.useComments<Line>>;

const ada = { id: 'a1', name: 'Ada', text: 'Is this right?' };
const reply = { id: 'a2', name: 'Me', text: 'It is.', mine: true };
const THREADS: Thread[] = [
  { id: 'a', place: { line: 9 }, entries: [ada, reply] },
  { id: 'b', place: { line: 2 }, entries: [{ id: 'b1', name: 'Grace', text: 'Too long' }] },
  {
    id: 'c',
    place: { line: 4 },
    resolved: true,
    entries: [{ id: 'c1', name: 'Ben', text: 'Old' }],
  },
];

/** What the viewer that is drawn has now. */
let state: State;
export const stateNow = (): State => state;
export const onShow = mock((_thread: Thread) => undefined);

/** A viewer as small as it can be: a button for each mark, and the list. */
function Viewer({ comments, lost }: { comments: Comments; lost?: string }) {
  state = ui.useComments<Line>();
  return jsx('div', {
    children: [
      jsx(ui.CommentToggle<Line>, { comments, state }),
      jsx(ui.CommentArea<Line>, {
        comments,
        state,
        placeLabel: ({ line }) => `Line ${line}`,
        orderOf: ({ place }) => place.line,
        isLost: ({ id }) => id === lost,
        onShow,
        onNew: () => state.pick(true),
        pickHint: 'Press a line.',
        whole: { label: 'Comment on line 1', place: { line: 1 } },
        children: comments.threads.map((thread) =>
          jsx(ui.CommentPin<Line>, { thread, state }, thread.id),
        ),
      }),
    ],
  });
}

export async function show(more: Partial<Comments> = {}, lost?: string): Promise<void> {
  onShow.mockClear();
  draw(Viewer, {
    comments: { threads: THREADS, ...more },
    ...(lost === undefined ? {} : { lost }),
  });
  await flush(60);
}
export const click = async (target: HTMLElement): Promise<void> => {
  target.click();
  await flush(60);
};
export const button = (text: string): HTMLElement => {
  const found = all('button').find((el) => el.textContent === text);
  if (found === undefined) throw new Error(`no button ${text}`);
  return found;
};
export const list = (): HTMLElement => one('section');
export const cards = (): string[] => all('[data-comment]').map((el) => el.dataset['comment'] ?? '');
export const field = (name: string): HTMLTextAreaElement => named(name) as HTMLTextAreaElement;
export const said = (): string =>
  all('[role="status"]')
    .map((el) => el.textContent)
    .join('');
export async function write(name: string, text: string): Promise<void> {
  field(name).value = text;
  field(name).dispatchEvent(new Event('input', { bubbles: true }));
  await flush(60);
}
export async function press(
  name: string,
  key: string,
  more: KeyboardEventInit = {},
): Promise<void> {
  field(name).dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }),
  );
  await flush(60);
}
export const PIN_A = 'Comment by Ada: Is this right?';
