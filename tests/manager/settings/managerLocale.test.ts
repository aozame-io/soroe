/** The manager booted in Japanese (`addons.setConfig({ locale })`), and its Language page. */
import { beforeAll, describe, expect, spyOn, test } from 'bun:test';

import { deliver, flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  type Boot,
  bootManager,
  entry,
  managerConfigScript,
} from '../../support/managerBoot';

setupDom(managerConfigScript());

let booted: Boot;

beforeAll(async () => {
  const { addons } = await import('../../../src/ui/manager/storybookApi');
  addons.setConfig({ locale: 'ja' });
  booted = await bootManager({
    url: '/?path=/settings/language',
    entries: [entry('Button', 'Primary')],
  });
});

const radios = (): HTMLInputElement[] =>
  $$('.soroe-setting input[name="soroe-locale"]').filter((el) => el instanceof HTMLInputElement);

describe('manager in Japanese', () => {
  test('the page, the sidebar and the toolbar are translated', () => {
    expect(document.documentElement.lang).toBe('ja');
    expect($('.soroe-choices-page h1').textContent).toBe('言語');
    expect($$('#app input[type="search"]').map((el) => el.getAttribute('placeholder'))).toEqual([
      'コンポーネントを絞り込む',
    ]);
  });

  test('names of stories stay as they are', () => {
    expect($('#app').textContent).toContain('Button');
  });

  test('every language is offered by its own name', () => {
    expect(radios().map((el) => el.value)).toEqual(['', 'en', 'ja', 'zh-CN']);
    expect(radios().map((el) => el.checked)).toEqual([true, false, false, false]);
    expect($('.soroe-setting').textContent).toContain('自動（日本語）');
    expect($('.soroe-setting').textContent).toContain('简体中文');
  });

  test('a choice is kept and draws the UI again', async () => {
    const reload = spyOn(location, 'reload').mockImplementation(() => undefined);
    const automatic = radios().at(0);
    const chinese = radios().at(-1);
    if (automatic === undefined || chinese === undefined) throw new Error('no radios');
    chinese.click();
    await flush();
    const { uiLocale } = await import('../../../src/ui/manager/settings/locale');
    expect(uiLocale()).toBe('zh-CN');
    automatic.click();
    await flush();
    expect(uiLocale()).toBe('ja');
    expect(reload).toHaveBeenCalledTimes(2);
    const { store } = await import('../../../src/ui/manager/state');
    expect(store.get('locale')).toBeNull();
  });

  test('each name is read in its own language, and the kept one is chosen', async () => {
    expect(radios().map((el) => el.closest('label')?.getAttribute('lang') ?? '')).toEqual([
      '',
      'en',
      'ja',
      'zh-CN',
    ]);
    expect($$('[role="tabpanel"] [role="radiogroup"] input')).toHaveLength(4);
    const { store } = await import('../../../src/ui/manager/state');
    store.set('locale', 'en');
    $('[data-page="settings"] [role="tab"]').click();
    await flush();
    $$('[data-page="settings"] [role="tab"]')
      .find((el) => el.textContent === '言語')
      ?.click();
    await flush();
    expect(radios().map((el) => el.checked)).toEqual([false, true, false, false]);
    store.set('locale', null);
  });

  test('the preview is told the language', async () => {
    deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, booted.preview.win);
    booted.api.selectStory('button--primary');
    await flush();
    expect(JSON.stringify(booted.preview.posted)).toContain('"locale":"ja"');
  });
});

describe('t', () => {
  test('fills the placeholders and places elements where the language wants them', async () => {
    const { t, tNodes } = await import('../../../src/ui/common/i18n');
    expect(t('Failed to open in editor — {error}', { error: 'x' })).toContain('x');
    const name = document.createElement('b');
    const nodes = tNodes('Reset {name}', { name });
    expect(nodes).toEqual([name, ' をリセット']);
  });

  test('can change to another language', async () => {
    const { currentLocale, setLocale, t } = await import('../../../src/ui/common/i18n');
    await setLocale('zh-CN');
    expect([currentLocale(), t('Language')]).toEqual(['zh-CN', '语言']);
    await setLocale('en');
    expect([currentLocale(), t('Language')]).toEqual(['en', 'Language']);
  });
});
