/** The steps that put a web app on the home screen: one item each, with the sign of the button in its place. */
import { afterEach, describe, expect, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { setupDom } from '../../dom';
import { all, clear, draw } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const LANGUAGES = [
  ['en-US', 'Add to Home Screen', 'Add to Dock', 'Open in external browser'],
  ['ja-JP', 'ホーム画面に追加', 'Dockに追加', '外部ブラウザで開く'],
  ['zh-CN', '添加到主屏幕', '添加到程序坞', '在浏览器打开'],
] as const;

const show = (locale: string, way: 'ios' | 'mac' | 'browser'): string[] => {
  const words = { ja: ui.ja, 'zh-Hans': ui.zhHans };
  draw(ui.UiProvider, { locale, words, children: jsx(ui.InstallSteps, { way }) });
  return all('ol > li').map((step) => step.textContent);
};

describe.each(LANGUAGES)('%s', (locale, home, dock, browser) => {
  test('an iPhone: three steps, and the sign is drawn once, inside the first', () => {
    const steps = show(locale, 'ios');
    expect(steps).toHaveLength(3);
    expect(steps[1]).toContain(home);
    expect(steps.join('')).not.toContain('{');
    expect(all('ol svg')).toHaveLength(1);
    // The words go on after the sign
    const [sign] = all('li:first-child > svg');
    expect(sign?.nextSibling?.textContent?.trim()).not.toBe('');
    expect(sign?.getAttribute('aria-hidden')).toBe('true');
  });
  test('a Mac: three steps without a sign', () => {
    const steps = show(locale, 'mac');
    expect(steps).toHaveLength(3);
    expect(steps[1]).toContain(dock);
    expect(all('ol svg')).toHaveLength(0);
  });
  test('inside another app: how to get to the browser', () => {
    const steps = show(locale, 'browser');
    expect(steps).toHaveLength(3);
    expect(steps[1]).toContain(browser);
    expect(all('ol svg')).toHaveLength(0);
  });
});
