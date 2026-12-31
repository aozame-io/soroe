/** Editing in the Code tab: what the manager sends to the preview, keeps, and shows. */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import { isRecord } from '../../../src/shared/guards';
import { deliver, flush, setupDom, waitFor } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  managerConfigScript,
  type Boot,
} from '../../support/managerBoot';
import { link } from '../../support/sidebar';

setupDom(managerConfigScript({}));

const ONE = 'button--one';
const TWO = 'button--two';
const OWN = '<Button label="Own" />';
let booted: Boot;

const send = async (data: Record<string, unknown>): Promise<void> => {
  deliver(data, booted.preview.win);
  await flush();
};
const prepared = (id: string, more: Record<string, unknown> = {}): Promise<void> =>
  send({
    type: 'storyPrepared',
    id,
    args: {},
    initialArgs: {},
    argTypes: {},
    parameters: {},
    storyGlobals: {},
    source: { code: OWN, language: 'tsx', editable: true },
    ...more,
  });
const area = (): HTMLTextAreaElement => {
  const el = $('#soroe-code-edit');
  if (!(el instanceof HTMLTextAreaElement)) throw new Error('no field');
  return el;
};
const panel = (): string => $('.soroe-panel-body').textContent;
const undo = (): HTMLElement | undefined =>
  $$('.soroe-panel-body button').find((el) => el.textContent.includes('Undo all edits'));
const type = async (code: string): Promise<void> => {
  area().value = code;
  area().dispatchEvent(new InputEvent('input', { bubbles: true }));
  await flush();
};
const sent = (kind: string): unknown[] =>
  booted.preview.posted.filter((msg) => isRecord(msg) && msg['type'] === kind);
const pick = async (id: string): Promise<void> => {
  $(link(id)).click();
  await flush();
  await prepared(id);
};

beforeAll(async () => {
  // happy-dom has none: the field then changes its text without the browser's undo history
  Reflect.set(document, 'execCommand', () => false);
  booted = await bootManager({
    url: `/?path=/story/${ONE}`,
    entries: [entry('Button', 'One'), entry('Button', 'Two')],
  });
  await send({ type: 'previewReady', globalTypes: {}, initialGlobals: {} });
  await prepared(ONE);
  $('[data-panel="code"][role="tab"]').click();
  await flush();
});
beforeEach(() => {
  booted.preview.posted.length = 0;
});

test('what is typed is sent once the reader pauses, and the tab says that it is edited', async () => {
  expect(area().value).toBe(OWN);
  expect(undo()).toBeUndefined();
  const before = area();
  await type('<Button la');
  await type('<Button label="New" />');
  expect(sent('editCode')).toEqual([]);
  await waitFor(() => sent('editCode').length > 0);
  expect(sent('editCode')).toMatchObject([{ id: ONE, code: '<Button label="New" />' }]);
  expect(area()).toBe(before);
  expect($('[data-panel="code"][role="tab"]').textContent).toContain('Edited');
  expect(panel()).toContain('Controls do not change it.');
  expect(location.href).not.toContain('New');
});

test('an error of the code, or of drawing it, stands under the field', async () => {
  const error = (): string => $('#soroe-code-edit-error').textContent;
  await send({ type: 'codeChecked', id: ONE, error: 'Line 1, column 2: Unexpected token' });
  expect(error()).toBe('Line 1, column 2: Unexpected token');
  await send({ type: 'codeChecked', id: ONE });
  expect(error()).toBe('');
  await send({ type: 'storyError', id: ONE, message: 'Card is not defined' });
  expect(error()).toStartWith('Card is not defined. Only the names');
  await send({ type: 'storyRendered', id: ONE, ms: 1 });
  await prepared(ONE);
  expect(error()).toBe('');
});

test('each story keeps its edit, which is sent along when it is opened again', async () => {
  await pick(TWO);
  expect(area().value).toBe(OWN);
  expect(undo()).toBeUndefined();
  booted.preview.posted.length = 0;
  await pick(ONE);
  expect(sent('selectStory')).toMatchObject([{ id: ONE, storyCode: '<Button label="New" />' }]);
  expect(area().value).toBe('<Button label="New" />');
});

test('the button puts the own code back', async () => {
  undo()?.click();
  await waitFor(() => sent('editCode').length > 0);
  expect(sent('editCode')).toHaveLength(1);
  expect(sent('editCode')).toEqual([expect.objectContaining({ id: ONE, code: undefined })]);
  expect(area().value).toBe(OWN);
  expect(undo()).toBeUndefined();
});

test('code that the preview cannot draw is only shown', async () => {
  await prepared(ONE, { source: { code: '<my-button>', language: 'html' } });
  expect($$('#soroe-code-edit')).toHaveLength(0);
  expect($('.soroe-panel-body code').textContent).toBe('<my-button>');
  await prepared(ONE, { source: undefined });
  expect(panel()).toContain('No source available.');
});
