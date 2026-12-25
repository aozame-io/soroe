/** The comments on a file, as every viewer of Soroe UI shows them: the list, and a new comment. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';
import {
  button,
  cards,
  click,
  field,
  list,
  onShow,
  PIN_A,
  press,
  said,
  show,
  stateNow,
  ui,
  write,
  type Line,
} from './commentStage';

afterEach(clear);

describe('the list', () => {
  test('is shown by a button that counts the open ones, in the order of the file', async () => {
    await show();
    expect(list().hidden).toBe(true);
    await click(named('2 open comments'));
    expect(list().hidden).toBe(false);
    expect(named('2 open comments').getAttribute('aria-pressed')).toBe('true');
    expect(cards()).toEqual(['b', 'a']);
    await click(named('Close'));
    expect(list().hidden).toBe(true);
  });

  test('a mark opens it at its thread, with all replies and the keyboard there', async () => {
    await show({ onReply: () => undefined });
    await click(named(PIN_A));
    expect(list().hidden).toBe(false);
    expect(named(PIN_A).getAttribute('aria-pressed')).toBe('true');
    expect(one('[data-comment="a"]').textContent).toContain('It is.');
    expect(document.activeElement).toBe(one('[data-comment="a"] button'));
    expect(all('textarea')).toHaveLength(1);
    // Chosen from its mark, its place is in sight already
    expect(onShow).not.toHaveBeenCalled();
  });

  test('a thread chosen in it is shown in the file; the others say how many replies they have', async () => {
    await show();
    await click(named('2 open comments'));
    expect(one('[data-comment="a"]').textContent).not.toContain('It is.');
    await click(button('1 reply'));
    expect(onShow.mock.calls.map(([thread]) => thread.id)).toEqual(['a']);
    expect(one('[data-comment="a"]').textContent).toContain('It is.');
    await click(one('[data-comment="b"]'));
    expect(onShow.mock.calls.map(([thread]) => thread.id)).toEqual(['a', 'b']);
  });

  test('a thread whose place is gone stays, and says so', async () => {
    await show({}, 'a');
    await click(named('2 open comments'));
    const gone = 'What this was about is no longer in the file.';
    expect(one('[data-comment="a"]').textContent).toContain(gone);
    expect(one('[data-comment="b"]').textContent).not.toContain(gone);
  });

  test('says that there are none, and while they load does not', async () => {
    await show({ threads: [] });
    await click(named('Comments'));
    expect(list().textContent).toContain('No comments yet');
    await show({ threads: [], loading: true });
    expect(list().textContent).not.toContain('No comments yet');
  });

  test('without functions there is nothing to press but the threads', async () => {
    await show();
    await click(named(PIN_A));
    expect(
      all('section button').map((el) => el.getAttribute('aria-label') ?? el.textContent),
    ).toEqual(['Close', 'Line 2', 'Line 9']);
    expect(all('textarea')).toHaveLength(0);
  });
});

describe('a new comment', () => {
  test('asks for a place, and the place in the hint needs no pointing', async () => {
    const onAdd = mock((_text: string, _place: Line) => undefined);
    await show({ onAdd });
    await click(named('2 open comments'));
    await click(named('Add a comment'));
    expect(stateNow().isPicking).toBe(true);
    expect(document.activeElement).toBe(button('Comment on line 1'));
    await click(button('Comment on line 1'));
    expect(stateNow().isPicking).toBe(false);
    expect(document.activeElement).toBe(field('New comment'));
    await write('New comment', '  Hello ');
    await press('New comment', 'Enter', { ctrlKey: true });
    expect(onAdd.mock.calls).toEqual([['Hello', { line: 1 }]]);
    expect(stateNow().draft).toBeUndefined();
    expect(said()).toContain('Comment added');
    expect(document.activeElement).toBe(list());
  });

  test('Escape stops the pointing, and gives up a field with nothing in it, but no written text', async () => {
    await show({ onAdd: () => undefined });
    await click(named('2 open comments'));
    await click(named('Add a comment'));
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await flush(60);
    expect(stateNow().isPicking).toBe(false);
    expect(document.activeElement).toBe(named('Add a comment'));
    stateNow().start({ line: 3 });
    await flush(60);
    await write('New comment', 'Hello');
    await press('New comment', 'Escape');
    expect(stateNow().draft).toEqual({ line: 3 });
    await write('New comment', '');
    await press('New comment', 'Escape');
    expect(stateNow().draft).toBeUndefined();
  });

  test('stays in the field when the app could not save it, and can be sent again', async () => {
    const answers = [Promise.withResolvers<undefined>(), Promise.withResolvers<undefined>()];
    let sent = 0;
    const onAdd = mock((_text: string) => {
      sent += 1;
      return answers[sent - 1]?.promise;
    });
    await show({ onAdd });
    stateNow().start({ line: 3 });
    await flush(60);
    await write('New comment', 'Hello');
    await press('New comment', 'Enter', { metaKey: true });
    await press('New comment', 'Enter', { metaKey: true });
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(field('New comment').readOnly).toBe(true);
    answers[0]?.reject(new Error('offline'));
    await waitFor(() => list().textContent.includes('That did not work. Please try again.'));
    expect(field('New comment').value).toBe('Hello');
    await press('New comment', 'Enter', { metaKey: true });
    expect(list().textContent).not.toContain('That did not work');
    answers[1]?.resolve(undefined);
    await waitFor(() => all('textarea').length === 0);
    expect(onAdd).toHaveBeenCalledTimes(2);
  });

  test('nothing but spaces is not sent', async () => {
    const onAdd = mock(() => undefined);
    await show({ onAdd });
    stateNow().start({ line: 3 });
    await flush(60);
    await write('New comment', '   ');
    await press('New comment', 'Enter', { ctrlKey: true });
    expect(onAdd).not.toHaveBeenCalled();
  });
});

test('without comments, only the file is drawn', async () => {
  function Bare() {
    return jsx(ui.CommentArea<Line>, {
      comments: undefined,
      state: ui.useComments<Line>(),
      placeLabel: () => '',
      onShow: () => undefined,
      onNew: () => undefined,
      pickHint: '',
      children: 'the file',
    });
  }
  draw(Bare, {});
  await flush(60);
  expect(all('section')).toHaveLength(0);
  expect(document.body.textContent).toContain('the file');
});

test('the button beside selected text leaves it selected', async () => {
  const onPress = mock(() => undefined);
  draw(ui.CommentOffer, { at: { left: '4px', top: '8px' }, onPress });
  await flush(60);
  const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
  one('button').dispatchEvent(down);
  expect(down.defaultPrevented).toBe(true);
  one('button').click();
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(one('button').style.left).toBe('4px');
});
