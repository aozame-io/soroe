/** The person in a VRM, in the viewer: the button that stops them, their faces and what is told of them. */
import { afterEach, describe, expect, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, named } from '../../../tests/stage';
import type { ModelAvatar } from '../src/avatar';
import type { ModelViewerProps } from '../src/modelViewer';
import { box, key, press, show, views } from './drawn';
import { fakeEngine, person } from './fakeEngine';

const MINA: ModelAvatar = {
  version: '1.0',
  name: 'Mina',
  authors: ['Soroe'],
  terms: { commercial: 'personal', credit: false, license: 'https://example.com/license' },
};
/** A viewer with her. The one of the test before is drawn on: it is waited for until she is there. */
async function meet(props: Partial<ModelViewerProps> = {}) {
  const more = person();
  const { engine, scene } = fakeEngine(
    { avatar: MINA, expressions: ['happy', 'Wink', 'constructor'] },
    undefined,
    more,
  );
  await show({ engine, ...props });
  await waitFor(() => scene.setLines.mock.calls.length > 0);
  await waitFor(() => views().value === (props.view ?? 'front'));
  return more;
}
/** The token that a page has where motion is welcome. */
const welcomeMotion = (): void => {
  const style = document.createElement('style');
  style.textContent = '[role="application"] { --soroe-motion-slow: 200ms }';
  document.head.append(style);
};
afterEach(() => {
  document.head.replaceChildren();
});

describe('a person', () => {
  test('is looked in the face, and moves until the button is pressed', async () => {
    welcomeMotion();
    const { live } = await meet();
    await waitFor(() => live.mock.calls.length > 2);
    press('Pause');
    await waitFor(() => all('[aria-label="Play"]').length === 1);
    const { length } = live.mock.calls;
    await Bun.sleep(60);
    expect(live.mock.calls.length).toBe(length);
    press('Play');
    await waitFor(() => live.mock.calls.length > length);
  });

  test('stands still for those who asked for less motion, until they want it', async () => {
    const { live } = await meet();
    await Bun.sleep(60);
    expect(live).not.toHaveBeenCalled();
    press('Play');
    await waitFor(() => live.mock.calls.length > 0);
  });

  test('is seen from where the app says', async () => {
    await meet({ view: 'back' });
    expect(views().value).toBe('back');
  });

  test('comes back to the front with Home', async () => {
    await meet();
    key('ArrowLeft');
    await waitFor(() => views().value === '');
    key('Home');
    await waitFor(() => views().value === 'front');
    expect(box().getAttribute('aria-label')).toBe('A chair');
  });

  test('makes the faces of the list', async () => {
    const { express } = await meet();
    const faces = named('Expression') as HTMLSelectElement;
    // The last one is also the name of something that every object has
    const texts = ['No expression', 'Happy', 'Wink', 'constructor'];
    expect([...faces.options].map(({ text }) => text)).toEqual(texts);
    const choose = (name: string): void => {
      faces.value = name;
      faces.dispatchEvent(new Event('change', { bubbles: true }));
    };
    choose('Wink');
    await waitFor(() => express.mock.calls.length === 1);
    choose('');
    await waitFor(() => express.mock.calls.length === 2);
    expect(express.mock.calls).toEqual([['Wink'], [undefined]]);
  });

  test('comes with who made them and what is allowed', async () => {
    await meet();
    press('Details');
    await waitFor(() => all('[role="group"][aria-label="Details"]').length === 1);
    const text = all('[role="group"][aria-label="Details"]')[0]?.textContent ?? '';
    ['Mina', 'Soroe', 'Individuals only', 'Not needed', 'VRM 1.0'].forEach((part) => {
      expect(text).toContain(part);
    });
    expect(all('[role="group"] a')).toHaveLength(0);
  });
});
