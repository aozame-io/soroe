/** The emoji picker and the button that opens it. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const { loadEmoji, emojiLanguage } = await import('../../../packages/ui/jsx/lib/emojiLoad');
/** How many loads fail before one gets through. Other test files get the real loader. */
let failing = 0;
void mock.module('../../../packages/ui/jsx/lib/emojiLoad', () => ({
  emojiLanguage,
  loadEmoji: (language: 'en' | 'ja' | 'zh') => {
    if (failing === 0) return loadEmoji(language);
    failing -= 1;
    return Promise.reject(new Error('offline'));
  },
}));
const ui = await import('../../../packages/ui/jsx/index');

type Props = Parameters<typeof ui.EmojiPicker>[0];
type Select = Props['onSelect'];
const selected = (): ReturnType<typeof mock<Select>> => mock<Select>(() => undefined);

beforeEach(() => {
  Object.assign(HTMLElement.prototype, {
    showPopover: () => undefined,
    hidePopover: mock(() => undefined),
  });
});
// Effects that are still waiting when the page goes would keep the next file's from running
afterEach(async () => {
  await flush(60);
  clear();
  failing = 0;
  await flush(60);
});

/** Waits until the names are there, or the load has failed. */
async function loaded(tries = 100): Promise<void> {
  await flush(20);
  // Then the effects of the drawing with the emoji
  await (tries > 0 && all('[aria-busy]').length > 0 ? loaded(tries - 1) : flush(60));
}
async function picker(props: Partial<Props> = {}): Promise<void> {
  draw(ui.EmojiPicker, { onSelect: selected(), ...props });
  await loaded();
}
const search = (): HTMLInputElement => one('input[type="search"]') as HTMLInputElement;
async function type(text: string): Promise<void> {
  search().value = text;
  search().dispatchEvent(new Event('input', { bubbles: true }));
  await flush(60);
}
function press(on: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  on.dispatchEvent(e);
  return e;
}
const cells = (): HTMLElement[] => all('[data-emoji]');
const groups = (): (string | undefined)[] =>
  all('[data-section]').map((section) => section.dataset['section']);
const status = (): string => one('[role="status"]').textContent;

describe('the emoji picker', () => {
  test('shows that it loads, then the emoji under the headings of their groups', async () => {
    draw(ui.EmojiPicker, { onSelect: selected(), className: 'mine' });
    expect(one('[aria-busy="true"]').textContent).toBe('Loading');
    expect(status()).toBe('Loading');
    await loaded();
    expect(all('[aria-busy]')).toEqual([]);
    expect(status()).toBe('');
    const root = one('[role="group"]');
    expect([root.getAttribute('aria-label'), root.className]).toEqual([
      'Emoji',
      'soroe-picker mine',
    ]);
    expect(groups()).toEqual([
      'smileys',
      'people',
      'animals',
      'food',
      'travel',
      'activities',
      'objects',
      'symbols',
      'flags',
    ]);
    const first = one('[data-section="smileys"]');
    expect(first.getAttribute('role')).toBe('group');
    expect(
      document.querySelector(`#${CSS.escape(first.getAttribute('aria-labelledby') ?? '')}`)
        ?.textContent,
    ).toBe('Smileys and emotion');
    const face = named('grinning face');
    expect([face.textContent, face.title, face.getAttribute('type')]).toEqual([
      '😀',
      'grinning face',
      'button',
    ]);
    expect(cells().length).toBeGreaterThan(1900);
  });

  test('the Tab key stops at one emoji only', async () => {
    await picker();
    expect(cells().filter((cell) => cell.tabIndex === 0)).toEqual([named('grinning face')]);
  });

  test('a press gives the emoji with its name, and the list of the ones used lately', async () => {
    const onSelect = selected();
    const onRecentChange = mock<(recent: string[]) => void>(() => undefined);
    await picker({ onSelect, onRecentChange, defaultRecent: ['🎉'] });
    named('cat face').click();
    await flush();
    expect(onSelect.mock.calls).toEqual([['🐱', { emoji: '🐱', plain: '🐱', name: 'cat face' }]]);
    expect(onRecentChange.mock.calls).toEqual([[['🐱', '🎉']]]);
    expect(groups()[0]).toBe('recent');
    expect(all('[data-section="recent"] [data-emoji]').map((cell) => cell.textContent)).toEqual([
      '🐱',
      '🎉',
    ]);
    // A press between the emoji chooses nothing
    one('[data-section="smileys"]').click();
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  test('the list of the app is shown as it is given', async () => {
    const onRecentChange = mock<(recent: string[]) => void>(() => undefined);
    await picker({ recent: ['👍'], onRecentChange });
    named('cat face').click();
    await flush();
    expect(onRecentChange.mock.calls).toEqual([[['🐱', '👍']]]);
    expect(all('[data-section="recent"] [data-emoji]').length).toBe(1);
  });

  test('a search shows what it found and how many, and Enter takes the first', async () => {
    const onSelect = selected();
    await picker({ onSelect });
    await type('cat face');
    expect(groups()).toEqual(['found']);
    expect(cells()[0]?.getAttribute('aria-label')).toBe('cat face');
    expect(status()).toBe(`${String(cells().length)} results`);
    expect(one('.soroe-count').textContent).toBe(status());
    expect(press(search(), 'Enter').defaultPrevented).toBe(true);
    expect(onSelect.mock.calls[0]?.[0]).toBe('🐱');
    await type('');
    expect(groups().length).toBe(10);
    // Without a search, Enter is not taken
    expect(press(search(), 'Enter').defaultPrevented).toBe(false);
  });

  test('a search that finds nothing says so, and the keys do nothing', async () => {
    const onSelect = selected();
    await picker({ onSelect });
    await type('zzzz');
    expect(cells()).toEqual([]);
    expect(status()).toBe('No results');
    expect(press(search(), 'Enter').defaultPrevented).toBe(false);
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('Enter that ends a conversion of Japanese takes no emoji', async () => {
    const onSelect = selected();
    await picker({ onSelect });
    await type('cat');
    press(search(), 'Enter', { isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('the down arrow goes from the search to the emoji, and the up arrow back', async () => {
    await picker();
    expect(press(search(), 'ArrowDown').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(named('grinning face'));
    expect(press(named('grinning face'), 'ArrowRight').defaultPrevented).toBe(true);
    const second = cells()[1];
    expect(document.activeElement).toBe(second ?? null);
    expect([named('grinning face').tabIndex, second?.tabIndex]).toEqual([-1, 0]);
    // No rows without a layout: up leads to the search field
    press(second ?? document.body, 'ArrowUp');
    expect(document.activeElement).toBe(search());
    // The emoji that was left is where the down arrow comes back to
    press(search(), 'ArrowDown');
    expect(document.activeElement).toBe(second ?? null);
    expect(press(second ?? document.body, 'a').defaultPrevented).toBe(false);
    expect(press(one('[data-section="smileys"]'), 'ArrowDown').defaultPrevented).toBe(false);
  });

  test('a skin tone is chosen from the hands, and the emoji that take one show it', async () => {
    const onToneChange = mock<(tone: number) => void>(() => undefined);
    const onSelect = selected();
    await picker({ onSelect, onToneChange, defaultTone: 3 });
    const button = named('Skin tone: Medium');
    expect([button.textContent, button.getAttribute('aria-expanded')]).toEqual(['✋🏽', 'false']);
    expect(named('thumbs up').textContent).toBe('👍🏽');
    button.click();
    await flush();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const tones = one(`#${CSS.escape(button.getAttribute('aria-controls') ?? '')}`);
    expect([tones.getAttribute('role'), tones.getAttribute('aria-label')]).toEqual([
      'group',
      'Skin tone',
    ]);
    expect([...tones.children].map((tone) => tone.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'false',
      'true',
      'false',
      'false',
    ]);
    named('Dark').click();
    await flush();
    expect(onToneChange.mock.calls).toEqual([[5]]);
    expect(named('Skin tone: Dark').getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(named('Skin tone: Dark'));
    named('thumbs up').click();
    expect(onSelect.mock.calls[0]).toEqual(['👍🏿', { emoji: '👍🏿', plain: '👍', name: 'thumbs up' }]);
  });

  test('the skin tone of the app stays until the app changes it', async () => {
    await picker({ tone: 1 });
    named('Skin tone: Light').click();
    await flush();
    named('Dark').click();
    await flush();
    expect(named('thumbs up').textContent).toBe('👍🏻');
  });

  test('the buttons of the groups go to them, and the one in sight is marked', async () => {
    await picker({ defaultRecent: ['🎉'] });
    const jump = (name: string): HTMLElement => one(`.soroe-jump[aria-label="${name}"]`);
    expect(all('.soroe-jump').length).toBe(10);
    expect(jump('Recently used').getAttribute('aria-current')).toBe('true');
    jump('Flags').click();
    await flush();
    expect(jump('Flags').getAttribute('aria-current')).toBe('true');
    expect(jump('Recently used').getAttribute('aria-current')).toBeNull();
    expect(one('[data-section="flags"] [data-emoji]').tabIndex).toBe(0);
    // Scrolling marks the group that is at the top: without a layout, the last
    one('.soroe-body').dispatchEvent(new Event('scroll'));
    await flush();
    expect(all('[aria-current="true"]').length).toBe(1);
  });

  test('Japanese names and groups, by the locale and the words of the provider', async () => {
    draw(ui.UiProvider, {
      locale: 'ja',
      words: { ja: ui.ja },
      children: jsx(ui.EmojiPicker, { onSelect: selected(), label: 'リアクション' }),
    });
    await loaded();
    expect(named('リアクション').getAttribute('role')).toBe('group');
    expect(named('にっこり笑う').textContent).toBe('😀');
    expect(one('[data-section="smileys"]').textContent).toStartWith('顔と気持ち');
    expect(search().placeholder).toBe('絵文字を検索');
    await type('すまいる');
    expect(cells()[0]?.textContent).toBe('😀');
  });

  test('`locale` alone changes the names', async () => {
    await picker({ locale: 'zh-CN' });
    expect(named('猫脸').textContent).toBe('🐱');
  });

  test('`autoFocus` puts the focus in the search field', async () => {
    await picker({ autoFocus: true });
    expect(document.activeElement).toBe(search());
  });

  test('a load that fails says so, and the button tries again', async () => {
    failing = 1;
    await picker();
    expect(status()).toBe('The emoji could not be loaded.');
    expect(all('[aria-busy]')).toEqual([]);
    expect(cells()).toEqual([]);
    const retry = all('button').find((button) => button.textContent === 'Try again');
    retry?.click();
    await loaded();
    expect(status()).toBe('');
    expect(cells().length).toBeGreaterThan(1900);
  });
});
