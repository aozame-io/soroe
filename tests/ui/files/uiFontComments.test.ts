/** The comments of the font viewer: where they are in a font, and how one gets there. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { join } from 'node:path';

import type { FontViewerProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';
import { fakeFonts } from './fakeFonts';
import { cmapOf, fontOf, FONTS, format12 } from './fontBytes';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

const GEIST = await Bun.file(join(FONTS, 'geist.woff')).bytes();
/** 600 Chinese characters: three pages. */
const LONG = fontOf({ cmap: cmapOf(format12([0x41, 0x41, 1], [0x4e_00, 0x50_57, 2])) });

beforeEach(() => fakeFonts({ onPage: new Set(), refuses: () => false }));
afterEach(async () => {
  clear();
  await flush();
});

async function show(props: FontViewerProps): Promise<void> {
  draw(ui.FontViewer, props);
  await waitFor(() => all('[role="tab"], svg + [role="status"]').length > 0);
}
async function open(tab: string): Promise<void> {
  all('[role="tab"]')
    .find((el) => el.textContent === tab)
    ?.click();
  await flush();
}
async function put(selector: string, value: string, type: string): Promise<void> {
  const field = one(selector) as HTMLInputElement;
  field.value = value;
  field.dispatchEvent(new Event(type, { bubbles: true }));
  await flush();
}
const cells = (): HTMLElement[] => all('.soroe-cell');

describe('comments', () => {
  const thread = (id: string, character?: string, resolved = false) => ({
    id,
    place: character === undefined ? {} : { character },
    resolved,
    entries: [{ id: `${id}-1`, name: 'Ada', text: `About ${id}` }],
  });
  const press = async (name: string): Promise<void> => {
    named(name).click();
    await flush();
  };
  const places = (): (string | null)[] =>
    all('[data-comment]').map((card) => card.querySelector('.soroe-place')?.textContent ?? null);

  test('are listed by character, and one that the font lacks says so', async () => {
    const threads = [thread('b', 'B'), thread('a', 'A'), thread('lost', 'あ'), thread('all')];
    await show({ src: GEIST, comments: { threads } });
    await press('4 open comments');
    expect(places()).toEqual(['Whole font', 'A U+0041', 'B U+0042', 'あ U+3042']);
    expect(all('.soroe-lost')).toHaveLength(1);
  });
  test('one that is chosen in the list goes to its character, on whatever page', async () => {
    const threads = [thread('far', '\u5057'), thread('done', 'A', true)];
    await show({ src: LONG, comments: { threads } });
    await press('1 open comment');
    one('[data-comment="far"] button.soroe-place').click();
    const chosen = '.soroe-cell[aria-pressed="true"]';
    await waitFor(() => all(chosen).some((cell) => cell.textContent === '\u5057'));
    expect(one(chosen).getAttribute('aria-label')).toBe('\u5057 U+5057, 1 open comment');
    // Only read: nothing here writes one
    expect(all('[aria-label^="Comment on"]')).toHaveLength(0);
    // What is dealt with has left the font
    await put('input[type="search"]', 'A', 'input');
    expect(cells().map((cell) => cell.getAttribute('aria-label'))).toEqual(['A U+0041']);
  });
  test('another font does not go to the character that was chosen in the one before', async () => {
    const comments = { threads: [thread('far', '\u5057')] };
    await show({ src: LONG, comments });
    await press('1 open comment');
    one('[data-comment="far"] button.soroe-place').click();
    const chosen = '.soroe-cell[aria-pressed="true"]';
    await waitFor(() => all(chosen).some((cell) => cell.textContent === '\u5057'));
    draw(ui.FontViewer, { src: GEIST, comments });
    await waitFor(() => cells().some((cell) => cell.textContent === 'B'));
    await flush();
    expect(all(chosen).map((cell) => cell.textContent)).toEqual(['!']);
  });
  test('are written on the chosen character, or on the font', async () => {
    const onAdd = mock((_text: string, _place: object) => undefined);
    await show({ src: GEIST, comments: { threads: [], onAdd } });
    const send = async (text: string): Promise<void> => {
      await put('textarea[aria-label="New comment"]', text, 'input');
      all('button')
        .findLast((button) => button.textContent === 'Comment')
        ?.click();
      await flush();
    };
    await press('Comments');
    await press('Add a comment');
    await send('Nice');
    await open('Characters');
    await press('B U+0042');
    await press('Comment on B U+0042');
    await send('Too wide');
    await press('C U+0043');
    await press('Add a comment');
    await send('Too thin');
    expect(onAdd.mock.calls.map(([text, place]) => [text, place])).toEqual([
      ['Nice', {}],
      ['Too wide', { character: 'B' }],
      ['Too thin', { character: 'C' }],
    ]);
  });
});
