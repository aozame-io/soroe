/** What the other side of a comparison is told: no more than what is new to it (happy-dom). */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import type { Shown } from '../../../src/ui/manager/review/compareTold';
import { setupDom } from '../../support/dom';
import { managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript());

const load = async () => ({
  ...(await import('../../../src/ui/manager/review/compareTold')),
  ...(await import('../../../src/ui/manager/state')),
});
let told: Awaited<ReturnType<typeof load>>;
beforeAll(async () => {
  told = await load();
});
beforeEach(() => {
  told.state.viewMode = 'story';
});

const NOW = {
  args: { label: 'A', size: 1 },
  globals: { theme: 'light', locale: 'en' },
  held: false,
};
const SHOWN: Shown = { id: 'a--b', src: '', frame: '', ...NOW };
const messages = (now: Partial<typeof NOW>, id = 'a--b'): unknown[] =>
  told.messagesFor(SHOWN, id, { ...NOW, ...now }).messages;

test('the same story gets only the args and the globals that are new', () => {
  expect(messages({})).toEqual([]);
  expect(messages({ args: { label: 'B', size: 1 } })).toEqual([
    { type: 'updateArgs', args: { label: 'B' } },
  ]);
  // An arg that is back to the story's own is no longer among them
  expect(messages({ args: { label: 'A' } as typeof NOW.args })).toEqual([
    { type: 'resetArgs', keys: ['size'] },
  ]);
  expect(messages({ globals: { theme: 'dark', locale: 'en' } })).toEqual([
    { type: 'setGlobals', globals: { theme: 'dark' } },
  ]);
});

test('another story, or one that now waits with its play function, is told as a whole', () => {
  const [other] = messages({}, 'a--c');
  expect(other).toMatchObject({
    type: 'selectStory',
    id: 'a--c',
    viewMode: 'story',
    args: NOW.args,
    globals: NOW.globals,
  });
  expect(other).not.toHaveProperty('autoplay');
  expect(messages({ held: true })).toEqual([
    expect.objectContaining({ type: 'selectStory', id: 'a--b', autoplay: false }),
  ]);
});

test('a docs page follows the language and the colors of this UI, a story does not', () => {
  expect(told.hasOtherUi(SHOWN)).toBe(false);
  told.state.viewMode = 'docs';
  expect(told.hasOtherUi(SHOWN)).toBe(true);
  const { messages: sent, ui } = told.messagesFor(SHOWN, 'a--b', NOW);
  expect(sent).toMatchObject([{ type: 'selectStory', locale: 'en' }]);
  // Once told, there is nothing more to say
  const after: Shown = ui === undefined ? SHOWN : { ...SHOWN, ui };
  expect(told.hasOtherUi(after)).toBe(false);
  expect(told.messagesFor(after, 'a--b', NOW).messages).toEqual([]);
});
