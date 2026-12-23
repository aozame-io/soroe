/** The text of the stories in the language of the toolbar. */
import { afterEach, expect, test } from 'bun:test';

import { h, type VNode } from 'preact';

import { jsx, jsxs } from '../react/jsxRuntime';
import { inEnglish, speak, translated } from '../stories/language';
// oxlint-disable-next-line import/no-unassigned-import -- hooks into Preact
import '../translated';

const propsOf = (vnode: VNode): unknown => vnode.props;

afterEach(() => {
  speak({});
});

test('a text is in the language chosen, and in English where there is no other', () => {
  expect(translated('Save')).toBe('Save');
  speak({ locale: 'ja-JP' });
  expect(translated('Save')).toBe('保存');
  expect(translated(' Copy')).toBe(' コピー');
  expect(translated('Finish: Buy milk')).toBe('完了にする: 牛乳を買う');
  expect(translated('190 icons')).toBe('190 個のアイコン');
  expect(translated('Button.tsx')).toBe('Button.tsx');
  speak({ locale: 'zh-CN' });
  expect(translated('Save')).toBe('保存');
  speak({ locale: 'de-DE' });
  expect(translated('Save')).toBe('Save');
});

test('Preact gets the texts of props and lists, and nothing that is compared', () => {
  const items = [{ id: 'Open', title: 'Open' }];
  const make = (): VNode => h('div', { id: 'Save', title: 'Save', items } as object, 'Cancel', 3);
  expect(propsOf(make())).toMatchObject({ title: 'Save', children: ['Cancel', 3] });
  speak({ locale: 'ja' });
  expect(propsOf(make())).toMatchObject({
    id: 'Save',
    title: '保存',
    items: [{ id: 'Open', title: '未完了' }],
    children: ['キャンセル', 3],
  });
  expect(items[0]?.title).toBe('Open');
  // An option without a value has its text as the value
  expect(propsOf(h('select', { value: 'Home' } as object))).toMatchObject({ value: 'ホーム' });
});

test('React gets the same texts, from its JSX runtime', () => {
  expect(jsx('button', { children: 'Save', type: 'button' }).props).toEqual({
    children: 'Save',
    type: 'button',
  });
  speak({ locale: 'ja' });
  expect(jsx('button', { children: 'Save', id: 'Save' }).props).toEqual({
    children: '保存',
    id: 'Save',
  });
  expect(jsxs('p', { children: ['Save', 'Cancel'] }).props).toEqual({
    children: ['保存', 'キャンセル'],
  });
});

test('a play that looks for English texts runs in English only', async () => {
  let runs = 0;
  const play = inEnglish(() => {
    runs += 1;
    return Promise.resolve();
  });
  await play({ globals: { locale: 'ja-JP' } });
  expect(runs).toBe(0);
  await play({ globals: { locale: 'en-US' } });
  await play({ globals: {} });
  expect(runs).toBe(2);
});
