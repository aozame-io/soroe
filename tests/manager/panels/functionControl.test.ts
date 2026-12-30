/** The control of a function arg in the panel: opening the field, writing, errors, and going back. */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import type { WrittenCode } from '../../../src/shared/channel/writtenCode';
import { isRecord } from '../../../src/shared/guards';
import { deliver, flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  managerConfigScript,
  type Boot,
} from '../../support/managerBoot';

setupDom(managerConfigScript());

let manager: Boot;
const ID = 'button--primary';
const INITIAL = { label: 'Hi', onClick: { __fn: 'spy' } };
const argTypes = {
  label: { control: 'text' },
  onClick: { name: 'onClick', action: 'onClick', control: { type: 'function' } },
  hidden: { action: 'hidden', control: false },
};

const prepare = (more: Record<string, unknown> = {}): void => {
  deliver(
    {
      type: 'storyPrepared',
      id: ID,
      args: INITIAL,
      initialArgs: INITIAL,
      argTypes,
      parameters: {},
      storyGlobals: {},
      ...more,
    },
    manager.preview.win,
  );
};
/** The canvas answers with the code and the name of the function that it made. */
const answer = (code: WrittenCode, label = 'Hi'): void => {
  const args = { label, onClick: { __fn: 'run' } };
  deliver({ type: 'argsUpdated', id: ID, args, code: { onClick: code } }, manager.preview.win);
};
const sent = (type: string) =>
  manager.preview.posted.filter((msg) => isRecord(msg) && msg['type'] === type);
const area = (): HTMLTextAreaElement => {
  const el = $('#ctl-onClick');
  if (!(el instanceof HTMLTextAreaElement)) throw new Error('no field');
  return el;
};
const type = (text: string): void => {
  area().value = text;
  area().dispatchEvent(new InputEvent('input', { bubbles: true }));
};
const alert = (): string => $('#ctl-onClick-error').textContent;

beforeAll(async () => {
  manager = await bootManager({
    url: `/?path=/story/${ID}`,
    entries: [entry('Button', 'Primary')],
  });
  deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, manager.preview.win);
});
beforeEach(() => {
  (document.activeElement as HTMLElement | null)?.blur();
  manager.preview.posted.length = 0;
  prepare();
});

test('a button opens the field; a control that is turned off has none', () => {
  expect($$('[id^=write-]')).toHaveLength(1);
  // Functions are not among the values to set, as in Storybook
  expect($$('.soroe-tabs-tab .soroe-badge')[0]?.textContent).toBe('1');
  $('#write-ctl-onClick').click();
  expect(document.activeElement).toBe(area());
  expect(area().value).toBe('(event) => {\n  \n}');
  expect(area().selectionStart).toBe('(event) => {\n  '.length);
  expect(sent('setCode')).toEqual([
    expect.objectContaining({ arg: 'onClick', code: '(event) => {\n  \n}' }),
  ]);
});

test('what is typed is used after a pause, or at once when the field is left', async () => {
  $('#write-ctl-onClick').click();
  manager.preview.posted.length = 0;
  type('(e) => 1');
  expect(sent('setCode')).toHaveLength(0);
  area().blur();
  expect(sent('setCode')).toHaveLength(1);
  type('(e) => 2');
  await flush(450);
  expect(sent('setCode')).toHaveLength(2);
});

test('errors are shown under the field, while someone types as well', () => {
  $('#write-ctl-onClick').click();
  type('(e) => {');
  area().dispatchEvent(new FocusEvent('blur'));
  expect(alert()).toContain('SyntaxError');
  type('(e) => x');
  area().dispatchEvent(new FocusEvent('blur'));
  expect(alert()).toBe('');
  const field = area();
  field.focus();
  answer({ text: '(e) => x', error: 'ReferenceError: x' });
  expect(area()).toBe(field);
  expect(alert()).toBe('Error when it was called: ReferenceError: x');
  // About a text that is no longer in the field
  answer({ text: '(e) => older', error: 'older' });
  expect(alert()).toContain('ReferenceError');
});

test('the code stays out of the address, and goes back to the canvas when that loads again', () => {
  answer({ text: 'abc' }, 'Changed');
  expect(location.search).toContain('args=label:Changed');
  expect(location.search).not.toContain('onClick');
  expect(area().value).toBe('abc');
  manager.preview.posted.length = 0;
  deliver({ type: 'storiesUpdated' }, manager.preview.win);
  expect(sent('selectStory')).toEqual([
    expect.objectContaining({ args: { label: 'Changed' }, code: { onClick: 'abc' } }),
  ]);
});

test('the button under the field gives the story its own function again', () => {
  answer({ text: '() => 1' });
  const back = $$('button').find((button) => button.textContent.includes('Back to the original'));
  back?.click();
  expect(sent('resetArgs')).toEqual([expect.objectContaining({ keys: ['onClick'] })]);
  prepare();
  expect($$('textarea')).toHaveLength(0);
});

test('a read-only row has no button', () => {
  prepare({
    argTypes: { ...argTypes, onClick: { ...argTypes.onClick, table: { readonly: true } } },
  });
  expect($$('[id^=write-]')).toHaveLength(0);
  expect($('[data-arg=onClick]').textContent).toContain('action → onClick');
});
