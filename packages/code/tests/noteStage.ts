/** Draws a viewer with comments, and finds and does what a person would. */
import { setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';

setupDom();
const { CodeViewer, DiffViewer } = await import('../src/index');
type CodeProps = Parameters<typeof CodeViewer>[0];
type DiffProps = Parameters<typeof DiffViewer>[0];
type CodeThread = NonNullable<CodeProps['comments']>['threads'][number];
type DiffThread = NonNullable<DiffProps['comments']>['threads'][number];

const entries = (id: string): CodeThread['entries'] => [
  { id: `${id}-1`, name: 'Ada', text: `About ${id}` },
];
export const note = (id: string, place: CodeThread['place'], resolved = false): CodeThread => ({
  id,
  place,
  resolved,
  entries: entries(id),
});
export const change = (id: string, place: DiffThread['place']): DiffThread => ({
  id,
  place,
  entries: entries(id),
});
/** What belongs to the comments is fetched first: the list is there with it. */
export const code = async (props: CodeProps): Promise<void> => {
  draw(CodeViewer, props);
  await waitFor(() => all('section').length > 0);
};
export const diff = async (props: DiffProps): Promise<void> => {
  draw(DiffViewer, props);
  await waitFor(() => all('section').length > 0);
};

/** The lines that have a mark, by the key of the line. */
export const pins = (): (string | undefined)[] =>
  all('[data-at] button').map((pin) => pin.closest<HTMLElement>('[data-at]')?.dataset['at']);
export const active = (): (string | undefined)[] =>
  all('[data-at]:is([class*="is-marked"], [class*="is-chosen"])').map((el) => el.dataset['at']);
export const card = (id: string): string => one(`[data-comment="${id}"]`).textContent;
export const button = (text: string): HTMLElement => {
  const found = all('button').find((el) => el.textContent === text);
  if (found === undefined) throw new Error(`no button ${text}`);
  return found;
};
export const has = (text: string): boolean => all('button').some((el) => el.textContent === text);
export const press = (key: string): boolean =>
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

export async function send(text: string): Promise<void> {
  await waitFor(() => all('textarea').length > 0);
  const field = one('textarea');
  if (!(field instanceof HTMLTextAreaElement)) throw new Error('no field');
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }),
  );
}

export function select(from: string, to: string, end = 3): void {
  const textOf = (at: string): Node => {
    const node = one(`[data-at="${at}"] [class*="text"]`).firstChild;
    if (node === null) throw new Error(`nothing in ${at}`);
    return node;
  };
  const range = document.createRange();
  range.setStart(textOf(from), 1);
  range.setEnd(textOf(to), end);
  document.getSelection()?.removeAllRanges();
  document.getSelection()?.addRange(range);
}

/** For `afterEach`. */
export const leave = (): void => {
  document.getSelection()?.removeAllRanges();
  clear();
};
