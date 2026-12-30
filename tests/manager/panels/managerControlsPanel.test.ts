/** Controls パネルの、画面の中での振る舞い: 件数、入力欄を保つこと、保存のボタンが無いこと。 */
import { beforeAll, describe, expect, test } from 'bun:test';

import { deliver, setupDom } from '../../support/dom';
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

const INITIAL = { label: 'Hi', size: 'm' };
const prepare = (args: Record<string, unknown>, more: Record<string, unknown> = {}): void => {
  deliver(
    {
      type: 'storyPrepared',
      id: 'button--primary',
      args,
      initialArgs: INITIAL,
      argTypes: { label: { control: 'text' }, size: { control: 'text' } },
      parameters: {},
      storyGlobals: {},
      ...more,
    },
    manager.preview.win,
  );
};

beforeAll(async () => {
  manager = await bootManager({
    url: '/?path=/story/button--primary',
    entries: [entry('Button', 'Primary')],
  });
  deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, manager.preview.win);
});

describe('the Controls panel', () => {
  test('the tab counts the args it lists, without the hidden ones', () => {
    const count = () => $$('.soroe-tabs-tab .soroe-badge').map((el) => el.textContent);
    prepare(INITIAL);
    expect(count()).toEqual(['2']);
    prepare(INITIAL, {
      argTypes: { label: { control: 'text' }, size: { table: { disable: true } } },
    });
    expect(count()).toEqual(['1']);
  });

  test('a changed value keeps the input, and nothing offers to write it to the story', () => {
    prepare(INITIAL);
    const input = $('#ctl-label');
    input.focus();
    deliver(
      { type: 'argsUpdated', id: 'button--primary', args: { ...INITIAL, label: 'B' } },
      manager.preview.win,
    );
    expect($('#ctl-label')).toBe(input);
    const names = $$('button').map((button) => button.textContent);
    expect(names).not.toContain('Update story');
    expect(names).not.toContain('Create new story');
  });
});
