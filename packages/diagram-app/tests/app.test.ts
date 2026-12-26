/** The window around the editor. */
import { afterEach, beforeEach, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, one } from '../../diagram/tests/page';
import { App, type AppProps } from '../src/app';
import { platform, type FileHandle } from '../src/platform';
import { createSession } from '../src/session';
import { wordsIn } from '../src/words';
import { drawing, fakeFile } from './fakes';

setupDom();

let launch: (files: FileHandle[]) => void;
beforeEach(async () => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { value: 800, configurable: true });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { value: 600, configurable: true });
  HTMLElement.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 800, 600);
  platform().launchQueue = {
    setConsumer(consumer) {
      launch = (files) => consumer({ files });
    },
  };
  const words = wordsIn('en');
  draw<AppProps>(App, { language: 'en', words, session: createSession(words) });
  await waitFor(() => all('g[transform^="scale"]').length > 0);
  await flush();
});
afterEach(clear);

const button = (text: string): HTMLElement => {
  const found = all('header button, dialog button').find((el) => el.textContent === text);
  if (found === undefined) throw new Error(`no button ${text}`);
  return found;
};
const key = async (name: string, more: KeyboardEventInit = {}): Promise<boolean> => {
  const event = new KeyboardEvent('keydown', {
    key: name,
    ctrlKey: true,
    bubbles: true,
    cancelable: true,
    ...more,
  });
  document.body.dispatchEvent(event);
  await flush();
  return event.defaultPrevented;
};
const addShape = async (): Promise<void> => {
  all('button')
    .find((el) => el.getAttribute('aria-label') === 'Rectangle' || el.title === 'Rectangle')
    ?.click();
  await waitFor(() => document.title.startsWith('•'));
};

test('opens the file it was started with, and saves it with the keyboard', async () => {
  const file = fakeFile('plan.drawio', drawing('Hello'));
  launch([]);
  launch([file]);
  await waitFor(() => all('[data-thing="a"]').length > 0);
  expect(document.title).toBe('plan.drawio – Soroe Diagram');
  expect(one('h1').textContent).toBe('plan.drawio');
  await addShape();
  expect(one('header [role="status"]').textContent).toBe('Edited');
  expect(await key('s')).toBe(true);
  await waitFor(() => !document.title.startsWith('•'));
  expect(file.text.match(/vertex="1"/gu)).toHaveLength(2);
  expect(await key('x')).toBe(false);
  expect(await key('s', { ctrlKey: false })).toBe(false);
});

test('asks before changes are thrown away, also when the window closes', async () => {
  const leaving = (): boolean => {
    const event = new Event('beforeunload', { cancelable: true });
    dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(leaving()).toBe(false);
  await addShape();
  expect(leaving()).toBe(true);
  button('New').click();
  await waitFor(() => all('dialog[open]').some((el) => el.textContent.includes('Discard')));
  button('Cancel').click();
  one('dialog[open], dialog#question').dispatchEvent(new Event('close'));
  await flush();
  expect(document.title.startsWith('•')).toBe(true);
  button('New').click();
  await waitFor(() => all('dialog#question').length > 0);
  button('Discard').click();
  await waitFor(() => !document.title.startsWith('•'));
});

test('“Open” in the menu of the editor, the button and the key all choose a file', async () => {
  let asked = 0;
  platform().showOpenFilePicker = async () => {
    asked += 1;
    throw new Error('broken');
  };
  button('Open').click();
  await key('o');
  all('button')
    .find((el) => el.textContent.trim() === 'File' || el.getAttribute('aria-label') === 'File')
    ?.click();
  await flush();
  all('[role="menuitem"]')
    .find((el) => el.textContent.trim().startsWith('Open'))
    ?.click();
  await waitFor(() => asked === 3);
  // The last refusal is told too, before the message is closed
  await flush();
  await waitFor(() => all('[role="alert"]').length === 1);
  all('[role="alert"] button')[0]?.click();
  await waitFor(() => all('[role="alert"]').length === 0);
  delete platform().showOpenFilePicker;
});

test('saves under another name', async () => {
  const names: string[] = [];
  platform().showSaveFilePicker = async ({ suggestedName }) => {
    names.push(suggestedName);
    return fakeFile('b.drawio', '');
  };
  button('Save as').click();
  await waitFor(() => document.title.startsWith('b.drawio'));
  await key('s', { shiftKey: true });
  button('Save').click();
  await flush();
  expect(names).toEqual(['Untitled.soroe', 'b.drawio']);
  delete platform().showSaveFilePicker;
});

test('offers to install itself while the browser would', async () => {
  let prompted = 0;
  const offer = (): Event =>
    Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      async prompt() {
        prompted += 1;
      },
    });
  const shown = (): boolean =>
    all('header button').some((el) => el.textContent === 'Install the app');
  expect(shown()).toBe(false);
  dispatchEvent(offer());
  await waitFor(shown);
  button('Install the app').click();
  await waitFor(() => !shown());
  expect(prompted).toBe(1);
  dispatchEvent(offer());
  await waitFor(shown);
  dispatchEvent(new Event('appinstalled'));
  await waitFor(() => !shown());
});
