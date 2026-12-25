/** The drawn viewer: comments on places of the model, and on a view of it. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, clear, named, one } from '../../../tests/stage';
import type { ModelViewerProps } from '../src/modelViewer';
import type { ModelPlace } from '../src/useModelComments';
import { box, key, press, show } from './drawn';
import { fakeEngine } from './fakeEngine';

beforeEach(() => {
  (
    [
      ['clientWidth', 400],
      ['clientHeight', 300],
    ] as const
  ).forEach(([name, value]) => {
    Object.defineProperty(HTMLElement.prototype, name, { value, configurable: true });
  });
  HTMLElement.prototype.setPointerCapture = () => undefined;
});
afterEach(clear);

type Comments = NonNullable<ModelViewerProps['comments']>;
type Thread = Comments['threads'][number];

const thread = (id: string, place: ModelPlace, resolved = false): Thread => ({
  id,
  place,
  resolved,
  entries: [{ id: `${id}-1`, name: 'Ada', text: `About ${id}` }],
});
const FRONT = { turn: 0, tilt: 0, distance: 1, target: [0, 0, 0] } as const;
const pin = (id: string): HTMLElement => named(`Comment by Ada: About ${id}`);
/** What `pins.ts` moves. */
const spot = (id: string): HTMLElement => pin(id).parentElement ?? document.body;
const pins = (): (string | null)[] =>
  all('[aria-label^="Comment by"]').map((el) => el.getAttribute('aria-label'));
const card = (id: string): HTMLElement => one(`[data-comment="${id}"]`);
const button = (text: string): HTMLElement => {
  const found = all('button').find((el) => el.textContent === text);
  if (found === undefined) throw new Error(`no button ${text}`);
  return found;
};
const pressAt = (x: number, y: number): void => {
  ['pointerdown', 'pointerup'].forEach((type) => {
    box().dispatchEvent(
      new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, button: 0, bubbles: true }),
    );
  });
};
const write = async (text: string): Promise<void> => {
  await waitFor(() => all('textarea').length === 1);
  const input = named('New comment') as HTMLTextAreaElement;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }),
  );
};
/** Opens a viewer without comments and asks for the place of a new one. */
async function pick(engine = fakeEngine()) {
  const onAdd = mock((_text: string, _place: ModelPlace) => undefined);
  await show({ engine: engine.engine, view: 'front', comments: { threads: [], onAdd } });
  press('Comments');
  await waitFor(() => all('[aria-label="Add a comment"]').length === 1);
  press('Add a comment');
  await waitFor(() => document.body.textContent.includes('Press the place on the model'));
  // What the viewer remembers for a press follows a frame later
  await Bun.sleep(50);
  return onAdd;
}

describe('the marks', () => {
  test('stand at their places, fainter behind the model and gone beside the picture', async () => {
    await show({
      comments: {
        threads: [
          thread('top', { point: [1, 0, 2] }),
          thread('under', { point: [2, -1, 1] }),
          thread('far', { point: [5, 0, 0] }),
          thread('view', { camera: FRONT }),
        ],
      },
    });
    await waitFor(() => spot('under').dataset['behind'] === '');
    expect(spot('top').style.getPropertyValue('translate')).toBe('100px 200px');
    expect(spot('top').dataset['behind']).toBeUndefined();
    expect(['top', 'under', 'far'].map((id) => spot(id).dataset['at'])).toEqual([
      'picture',
      'picture',
      'outside',
    ]);
    // One on a view has no place to mark
    expect(pins()).toHaveLength(3);
  });

  test('a press on one opens the list at its comment', async () => {
    await show({ comments: { threads: [thread('one', { point: [1, 0, 1] })] } });
    pin('one').click();
    await waitFor(() => document.activeElement === card('one').querySelector('button'));
    expect(pin('one').getAttribute('aria-pressed')).toBe('true');
  });

  test('a resolved one has none', async () => {
    const threads = [
      thread('done', { point: [1, 0, 1] }, true),
      thread('open', { point: [1, 0, 1] }),
    ];
    await show({ comments: { threads } });
    expect(pins()).toEqual(['Comment by Ada: About open']);
  });

  test('without `comments` there is nothing about them', async () => {
    await show();
    expect(all('[aria-label="Comments"]')).toHaveLength(0);
  });
});

describe('a comment that is chosen in the list', () => {
  test('is seen from where it was written, or comes to the middle', async () => {
    const { engine, drawn } = fakeEngine();
    const threads = [
      thread('seen', { point: [1, 0, 1], camera: { ...FRONT, turn: 90 } }),
      thread('point', { point: [2, 0, 1] }),
    ];
    await show({ engine, comments: { threads } });
    press('2 open comments');
    await waitFor(() => all('[data-comment]').length === 2);
    expect(card('seen').textContent).toContain('Right side');
    expect(card('point').textContent).toContain('3D model');
    card('seen').querySelector('button')?.click();
    await waitFor(() => drawn.at(-1)?.turn === 90);
    card('point').querySelector('button')?.click();
    await waitFor(() => drawn.at(-1)?.target[0] === 0.2);
    expect(drawn.at(-1)).toMatchObject({ turn: 90, target: [0.2, 0, 0.1] });
  });

  test('says when nothing of a newer model is at its place', async () => {
    const { engine, drawn } = fakeEngine();
    const threads = [thread('gone', { point: [1, 3, 1] }), thread('here', { point: [1, 0, 1] })];
    await show({ engine, comments: { threads } });
    press('2 open comments');
    await waitFor(() => card('gone').textContent.includes('no longer in the file'));
    expect(card('here').textContent).not.toContain('no longer in the file');
    expect(pins()).toEqual(['Comment by Ada: About here']);
    const before = drawn.at(-1);
    card('gone').querySelector('button')?.click();
    await Bun.sleep(50);
    expect(drawn.at(-1)).toEqual(before);
  });
});

describe('a new comment', () => {
  test('goes to the place that is pressed, with the camera; beside the model nothing happens', async () => {
    const onAdd = await pick();
    pressAt(50, 100);
    expect(all('textarea')).toHaveLength(0);
    pressAt(200, 100);
    await write('Too thin?');
    await waitFor(() => onAdd.mock.calls.length === 1);
    expect(onAdd.mock.calls).toEqual([['Too thin?', { point: [2, 0, 1], camera: FRONT }]]);
  });

  test('a second press right after it does not turn the model away', async () => {
    const engine = fakeEngine();
    await pick(engine);
    pressAt(200, 100);
    await waitFor(() => all('textarea').length === 1);
    box().dispatchEvent(new MouseEvent('dblclick', { clientX: 200, clientY: 100 }));
    await Bun.sleep(50);
    expect(engine.drawn.at(-1)).toEqual(FRONT);
  });

  test('the keyboard takes the middle of the picture', async () => {
    const onAdd = await pick();
    expect(key('Enter').defaultPrevented).toBe(true);
    await write('In the middle');
    await waitFor(() => onAdd.mock.calls.length === 1);
    expect(onAdd.mock.calls[0]?.[1]).toEqual({ point: [2, 0, 1.5], camera: FRONT });
    // Without a comment to place it is not a key of the viewer
    expect(key('Enter').defaultPrevented).toBe(false);
  });

  test('or the model as it is seen now, without a place', async () => {
    const onAdd = await pick();
    press('Turn left');
    await waitFor(() => all('[role="status"]').some((el) => el.textContent === 'Front right'));
    button('Comment on this view').click();
    await write('Nice side');
    await waitFor(() => onAdd.mock.calls.length === 1);
    expect(onAdd.mock.calls[0]?.[1]).toEqual({ camera: { ...FRONT, turn: 45 } });
  });

  test('a press is only for looking when nobody asked for a place', async () => {
    const onAdd = mock();
    await show({ comments: { threads: [], onAdd } });
    pressAt(200, 100);
    await Bun.sleep(50);
    expect(all('textarea')).toHaveLength(0);
  });
});
