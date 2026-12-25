/** The icon picker, the button that opens it, and the icon that was chosen. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const real = { ...(await import('../../../packages/ui/jsx/lib/iconLoad')) };
/** How many loads fail before one gets through. */
let failing = 0;
const orFail =
  <A extends unknown[], T>(load: (...args: A) => Promise<T>) =>
  (...args: A): Promise<T> => {
    if (failing === 0) return load(...args);
    failing -= 1;
    return Promise.reject(new Error('offline'));
  };
void mock.module('../../../packages/ui/jsx/lib/iconLoad', () => ({
  ...real,
  loadIcons: orFail(real.loadIcons),
  loadDrawings: orFail(real.loadDrawings),
}));
const ui = await import('../../../packages/ui/jsx/index');

type Props = Parameters<typeof ui.IconPicker>[0];
type Change = NonNullable<Props['onChange']>;
const heard = (): ReturnType<typeof mock<Change>> => mock<Change>(() => undefined);
const hide = mock(() => undefined);

beforeEach(() => {
  hide.mockClear();
  Object.assign(HTMLElement.prototype, { showPopover: () => undefined, hidePopover: hide });
});
// Effects that are still waiting when the page goes would keep the next file's from running
afterEach(async () => {
  await flush(60);
  clear();
  failing = 0;
  await flush(60);
});

async function loaded(tries = 100): Promise<void> {
  await flush(20);
  await (tries > 0 && all('[aria-busy]').length > 0 ? loaded(tries - 1) : flush(60));
}
async function picker(props: Props = {}): Promise<void> {
  draw(ui.IconPicker, props);
  await loaded();
}
const search = (): HTMLInputElement => one('input[type="search"]') as HTMLInputElement;
async function type(text: string): Promise<void> {
  search().value = text;
  search().dispatchEvent(new Event('input', { bubbles: true }));
  await flush(60);
}
const press = (on: Element, key: string): void => {
  on.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
};
const cells = (): HTMLElement[] => all('[data-icon]');
const radio = (name: string): HTMLInputElement => {
  const input = all('input[type="radio"]').find(
    (el) =>
      el.getAttribute('aria-label') === name ||
      (el.parentElement?.querySelector(`[aria-label="${name}"]`) ?? null) !== null,
  );
  if (!(input instanceof HTMLInputElement)) throw new Error(`no ${name}`);
  return input;
};
async function choose(name: string): Promise<void> {
  radio(name).click();
  await flush(60);
}
const status = (): string => all('[role="status"]').at(-1)?.textContent ?? '';
const body = (): string => one('.soroe-body').getAttribute('style') ?? '';

describe('the icon picker', () => {
  test('shows that it loads, then the icons by group, with one stop for the Tab key', async () => {
    draw(ui.IconPicker, { className: 'mine' });
    expect(one('[aria-busy="true"]').textContent).toBe('Loading');
    await loaded();
    expect(all('[aria-busy]')).toEqual([]);
    const root = one('[role="group"]');
    expect([root.getAttribute('aria-label'), root.classList.contains('mine')]).toEqual([
      'Icon',
      true,
    ]);
    expect(all('[data-section]')[0]?.textContent).toBe('Arrows and directions');
    expect(cells().length).toBeGreaterThan(200);
    expect(named('Arrow up').querySelector('path')).not.toBeNull();
    expect(cells().filter((cell) => cell.tabIndex === 0)).toEqual([named('Arrow up')]);
  });

  test('a press gives the icon with the style and the color that were set before', async () => {
    const onChange = heard();
    const onPick = heard();
    await picker({ onChange, onPick });
    await choose('Solid');
    await choose('Red');
    // There is no icon yet to give
    expect(onChange).not.toHaveBeenCalled();
    expect(body()).toContain('--soroe-icon-solid: 1');
    expect(body()).toContain('#e03e3e');
    named('Star').click();
    await flush(60);
    const star = { name: 'StarIcon', iconStyle: 'solid', color: '#e03e3e' } as const;
    expect(onChange.mock.calls).toEqual([[star]]);
    expect(onPick.mock.calls).toEqual([[star]]);
    expect(named('Star').getAttribute('aria-pressed')).toBe('true');
    // The chosen icon changes with its style and its color, which picks no icon
    await choose('Thin');
    await choose('Text color');
    expect(onChange.mock.calls.slice(1)).toEqual([
      [{ ...star, iconStyle: 'thin' }],
      [{ ...star, iconStyle: 'thin', color: 'currentColor' }],
    ]);
    expect(onPick).toHaveBeenCalledTimes(1);
    // A press between the icons chooses nothing
    one('[data-section]').click();
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  test('the value of the app is shown, until the app changes it', async () => {
    const onChange = heard();
    const value = { name: 'HeartIcon', iconStyle: 'bold', color: '#3178D8' } as const;
    await picker({ value, onChange });
    expect(named('Heart').getAttribute('aria-pressed')).toBe('true');
    expect(named('Heart').tabIndex).toBe(0);
    expect([radio('Bold').checked, radio('Blue').checked]).toEqual([true, true]);
    named('Star').click();
    await flush(60);
    expect(onChange.mock.calls).toEqual([[{ ...value, name: 'StarIcon' }]]);
    expect(named('Star').getAttribute('aria-pressed')).toBe('false');
    // Taken away by the app: nothing is chosen, whatever was pressed before
    await picker({ value: null, onChange });
    expect(all('[aria-pressed="true"]')).toEqual([]);
  });

  test('a kept color is only ever a color, and loads no picture', async () => {
    await picker({ value: { name: 'StarIcon', color: 'url(https://example.com/a.png)' } });
    const styles = all('[class*="chip"]').map((el) => el.getAttribute('style') ?? '');
    expect(styles.length).toBeGreaterThan(7);
    expect(styles.filter((style) => /url|background:/u.test(style))).toEqual([]);
  });

  test('a color that is not in the list is on the button for other colors', async () => {
    await picker({ defaultValue: { name: 'StarIcon', color: '#123456' } });
    expect(all('input[type="radio"][aria-label]:checked')).toEqual([]);
    expect(named('Another color: #123456').tagName).toBe('BUTTON');
    const code = one('[role="dialog"] input:not([type="range"])') as HTMLInputElement;
    expect(code.value).toBe('#123456');
  });

  test('only the icons, the styles and the colors that the app names', async () => {
    const onChange = heard();
    await picker({
      onChange,
      icons: ['StarIcon', 'HeartIcon', 'NoSuchIcon'],
      iconStyles: ['solid'],
      colors: [],
      onlyColors: true,
      // Not one of the styles to choose from
      defaultValue: { name: 'StarIcon', iconStyle: 'thin' },
    });
    expect(cells().map((cell) => cell.dataset['icon'])).toEqual(['HeartIcon', 'StarIcon']);
    expect(all('input[type="radio"]')).toEqual([]);
    expect(all('[role="dialog"]')).toEqual([]);
    named('Heart').click();
    expect(onChange.mock.calls).toEqual([
      [{ name: 'HeartIcon', iconStyle: 'solid', color: 'currentColor' }],
    ]);
  });

  test('the search, and the keys between its field and the icons', async () => {
    const onPick = heard();
    await picker({ onPick, autoFocus: true });
    expect(document.activeElement).toBe(search());
    await type('magnifier');
    expect(cells().map((cell) => cell.title)).toEqual(['Search']);
    expect(status()).toBe('1 result');
    press(search(), 'Enter');
    expect(onPick.mock.calls[0]?.[0].name).toBe('SearchIcon');
    await type('zzzz');
    expect(cells()).toEqual([]);
    expect(one('.soroe-none').textContent).toBe('No results');
    await type('');
    press(search(), 'ArrowDown');
    expect(document.activeElement).toBe(named('Search'));
    press(named('Search'), 'ArrowRight');
    expect(document.activeElement).toBe(named('Zoom in'));
  });

  test('Japanese names, by the locale and the words of the provider', async () => {
    draw(ui.UiProvider, {
      locale: 'ja',
      words: { ja: ui.ja },
      children: jsx(ui.IconPicker, { onPick: heard() }),
    });
    await loaded();
    expect(named('アイコン').getAttribute('role')).toBe('group');
    expect(search().placeholder).toBe('アイコンを検索');
    expect(named('星').dataset['icon']).toBe('StarIcon');
    expect(radio('ソリッド').checked).toBe(false);
  });

  test('a load that fails says so, and the button tries again', async () => {
    // Also the icons of the row of styles, which load for themselves
    failing = 100;
    await picker();
    expect(status()).toBe('The icons could not be loaded.');
    expect(cells()).toEqual([]);
    failing = 0;
    all('button')
      .find((button) => button.textContent === 'Try again')
      ?.click();
    await loaded();
    expect(cells().length).toBeGreaterThan(200);
  });
});

describe('the button that opens it', () => {
  type ButtonProps = Parameters<typeof ui.IconPickerButton>[0];
  async function open(props: ButtonProps, isOpen = true): Promise<HTMLElement> {
    draw(ui.IconPickerButton, props);
    await flush(60);
    const panel = one('[popover]');
    Object.assign(panel, { matches: (selector: string) => selector === ':popover-open' && isOpen });
    panel.dispatchEvent(new Event('toggle'));
    await loaded();
    return panel;
  }

  test('a press on an icon closes it and shows on the button; a style and a color do not close', async () => {
    const onChange = heard();
    const onPick = heard();
    const panel = await open({ label: 'Icon of the folder', onChange, onPick });
    expect(panel.getAttribute('aria-label')).toBe('Icon of the folder');
    expect(document.activeElement).toBe(search());
    named('Folder').click();
    await flush(60);
    expect(hide).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledTimes(1);
    await choose('Green');
    expect(hide).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls.at(-1)?.[0]).toEqual({
      name: 'FolderIcon',
      iconStyle: 'line',
      color: '#2b8a4b',
    });
    const [opener] = all('button');
    expect(opener?.querySelector('svg')?.getAttribute('color')).toBe('#2b8a4b');
  });

  test('the value of the app is on the button, and nothing is in the closed popup', async () => {
    const panel = await open({ value: { name: 'StarIcon', color: 'teal' }, disabled: true }, false);
    expect(panel.childElementCount).toBe(0);
    expect(named('Icon')).toHaveProperty('disabled', true);
    expect(one('button svg').getAttribute('color')).toBe('teal');
    await open({ value: null }, false);
    expect(one('button svg').getAttribute('color')).toBeNull();
  });
});

describe('the chosen icon', () => {
  type Picked = Parameters<typeof ui.PickedIcon>[0];
  async function picked(props: Picked): Promise<HTMLElement> {
    draw(ui.PickedIcon, props);
    await flush(80);
    return one('svg');
  }

  test('is drawn in its style, its color and its size, and says its label', async () => {
    const icon = await picked({
      name: 'StarIcon',
      iconStyle: 'sharp',
      color: 'red',
      size: 24,
      label: 'Favorite',
      className: 'mine',
    });
    expect(
      ['width', 'color', 'role', 'aria-label', 'class'].map((name) => icon.getAttribute(name)),
    ).toEqual(['24', 'red', 'img', 'Favorite', 'mine']);
    expect(icon.getAttribute('style')).toContain('--soroe-icon-join: miter');
    expect(icon.querySelector('path')).not.toBeNull();
  });

  test('without a style, or with one that is none, it has that of the theme, and a name that is not there draws nothing', async () => {
    const icon = await picked({ name: 'StarIcon' });
    expect(icon.getAttribute('style')).not.toContain('--soroe-icon-');
    clear();
    const odd = await picked({ name: 'StarIcon', iconStyle: 'wavy' as Picked['iconStyle'] });
    expect(odd.getAttribute('style')).toBe(icon.getAttribute('style'));
    expect(odd.querySelector('path')).not.toBeNull();
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    clear();
    const unknown = await picked({ name: 'NoSuchIcon' });
    expect(unknown.childElementCount).toBe(0);
  });
});
