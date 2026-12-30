/** The themes and links addons on a real page: what the decorators put there, and what a click opens. */
import { afterEach, describe, expect, test } from 'bun:test';

import type { PreviewApi } from '../../src/previewApi';
import type { Decorator, StoryContext } from '../../src/shared/types';
import { withThemeByClassName, withThemeByDataAttribute } from '../../src/ui/addons/themes/index';
import { setupDom } from '../support/dom';

setupDom();

const html = (): HTMLElement => document.documentElement;
const show = (decorator: Decorator, theme?: string, themes: unknown = {}): unknown =>
  Reflect.apply(decorator, undefined, [
    () => 'story',
    { globals: { theme }, parameters: { themes } } as unknown as StoryContext,
  ]);

afterEach(() => {
  html().removeAttribute('class');
  delete html().dataset['theme'];
  document.body.replaceChildren();
});

describe('themes', () => {
  test('by class: the classes of one theme at a time, beside those of the project', () => {
    html().className = 'mine';
    const decorator = withThemeByClassName({
      themes: { light: '', dark: 'dark  night', sepia: 'sepia' },
      defaultTheme: 'dark',
    });
    expect(show(decorator)).toBe('story');
    expect(html().className).toBe('mine dark night');
    show(decorator, 'sepia');
    expect(html().className).toBe('mine sepia');
    show(decorator, 'light');
    expect(html().className).toBe('mine');
    show(decorator, 'sepia', { themeOverride: 'dark' });
    expect(html().className).toBe('mine dark night');
    // A theme that does not exist is the default one; `disable` leaves the page alone
    show(decorator, 'nope');
    expect(html().className).toBe('mine dark night');
    show(decorator, 'sepia', { disable: true });
    expect(html().className).toBe('mine dark night');
  });

  test('by attribute: data-theme on html, unless told otherwise', () => {
    const themes = { light: 'l', dark: 'd' };
    show(withThemeByDataAttribute({ themes }), 'dark');
    expect(html().dataset['theme']).toBe('d');
    show(withThemeByDataAttribute({ themes }));
    expect(html().dataset['theme']).toBe('l'); // the first one
    const own = { themes, parentSelector: 'body', attributeName: 'data-mode' };
    show(withThemeByDataAttribute(own), 'dark');
    expect(document.body.dataset['mode']).toBe('d');
    expect(html().dataset['theme']).toBe('l');
    delete document.body.dataset['mode'];
  });

  test('a parent that is not on the page is left out, and the story still shows', () => {
    const themes = { light: 'l' };
    expect(show(withThemeByClassName({ themes, parentSelector: '#no' }))).toBe('story');
    expect(show(withThemeByDataAttribute({ themes, parentSelector: '#no' }))).toBe('story');
  });
});

test('links: the title and name on the element clicked, or around it', async () => {
  const { default: addon } = await import('../../src/ui/addons/links/preview');
  const opened: unknown[] = [];
  let current: { title: string } | undefined = { title: 'Here' };
  addon.setup?.({
    navigate: (to: unknown) => {
      opened.push(to);
    },
    currentContext: () => current,
  } as unknown as PreviewApi);
  /** Clicks the `<b>` in `markup`; whether the browser still follows the link. */
  const click = (markup: string): boolean => {
    document.body.innerHTML = markup;
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    document.querySelector('b')?.dispatchEvent(event);
    return !event.defaultPrevented;
  };
  expect(click('<a href="#" data-sb-kind="Card" data-sb-story="Big"><b>x</b></a>')).toBe(false);
  expect(click('<b data-soroe-title="Card">x</b>')).toBe(false);
  expect(click('<b data-sb-story="Small">x</b>')).toBe(false);
  expect(opened).toStrictEqual([
    { title: 'Card', name: 'Big' },
    { title: 'Card' },
    { title: 'Here', name: 'Small' },
  ]);
  opened.length = 0;
  expect(click('<a href="#"><b>x</b></a>')).toBe(true);
  // On a page without a story there is nothing it could mean
  current = undefined;
  expect(click('<b data-sb-story="Small">x</b>')).toBe(true);
  document.dispatchEvent(new MouseEvent('click')); // not on an element
  expect(opened).toEqual([]);
});
