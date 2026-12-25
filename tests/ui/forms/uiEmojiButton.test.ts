/** The button that opens the emoji picker, and typing an emoji into a field. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

type Select = Parameters<typeof ui.EmojiPicker>[0]['onSelect'];
const selected = (): ReturnType<typeof mock<Select>> => mock<Select>(() => undefined);
const hide = mock(() => undefined);

beforeEach(() => {
  hide.mockClear();
  Object.assign(HTMLElement.prototype, { showPopover: () => undefined, hidePopover: hide });
});
// Effects that are still waiting when the page goes would keep the next file's from running
afterEach(async () => {
  await flush(60);
  clear();
  await flush(60);
});
const search = (): HTMLInputElement => one('input[type="search"]') as HTMLInputElement;

describe('the button that opens the emoji picker', () => {
  type ButtonProps = Parameters<typeof ui.EmojiButton>[0];
  async function button(props: Partial<ButtonProps> = {}): Promise<HTMLElement> {
    draw(ui.EmojiButton, { onSelect: selected(), ...props });
    await flush(60);
    return one('[popover]');
  }
  async function open(panel: HTMLElement, isOpen = true): Promise<void> {
    Object.assign(panel, { matches: (selector: string) => selector === ':popover-open' && isOpen });
    panel.dispatchEvent(new Event('toggle'));
    await flush(40);
    // oxlint-disable-next-line no-restricted-syntax -- 名前が届くまで待つ
    for (let tries = 0; tries < 100 && all('[aria-busy]').length > 0; tries += 1)
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await flush(20);
  }

  test('is a button that names the popup it opens, which is empty until then', async () => {
    const panel = await button({ align: 'end' });
    const opener = named('Emoji');
    expect([
      opener.tagName,
      opener.getAttribute('commandfor'),
      opener.getAttribute('command'),
    ]).toEqual(['BUTTON', panel.id, 'toggle-popover']);
    expect([
      panel.getAttribute('role'),
      panel.getAttribute('aria-label'),
      panel.childElementCount,
    ]).toEqual(['dialog', 'Emoji', 0]);
  });

  test('the picker is drawn when it opens, with the focus in the search, and goes when it closes', async () => {
    const panel = await button({ label: 'Add a reaction', defaultTone: 2 });
    await open(panel);
    expect(panel.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe(
      'Add a reaction',
    );
    expect(document.activeElement).toBe(search());
    expect(named('thumbs up').textContent).toBe('👍🏼');
    await open(panel, false);
    expect(panel.childElementCount).toBe(0);
  });

  test('a choice closes it, unless it is to stay open', async () => {
    const onSelect = selected();
    const panel = await button({ onSelect });
    await open(panel);
    named('cat face').click();
    expect(onSelect.mock.calls[0]?.[0]).toBe('🐱');
    expect(hide).toHaveBeenCalledTimes(1);
    clear();
    const kept = await button({ onSelect, keepOpen: true, disabled: true });
    expect(named('Emoji')).toHaveProperty('disabled', true);
    await open(kept);
    named('cat face').click();
    expect(hide).toHaveBeenCalledTimes(1);
  });
});

describe('typing an emoji into a field', () => {
  test('it goes where the caret is, the field hears it, and has the focus', () => {
    const field = document.createElement('textarea');
    document.body.append(field);
    field.value = 'See you';
    field.setSelectionRange(3, 3);
    const heard: (string | null)[] = [];
    field.addEventListener('input', (e) => {
      heard.push(e instanceof InputEvent ? e.data : null);
    });
    ui.insertAtCaret(field, '🎉');
    expect([field.value, document.activeElement === field]).toEqual(['See🎉 you', true]);
    expect(heard).toEqual(['🎉']);
    field.setSelectionRange(0, 3);
    ui.insertAtCaret(field, '👋');
    expect(field.value).toBe('👋🎉 you');
    field.remove();
  });

  test('the browser types it where it can, so that undo takes it back', () => {
    const field = document.createElement('input');
    document.body.append(field);
    const typed = mock<(command: string, ui: boolean, text: string) => boolean>(() => true);
    Object.assign(document, { execCommand: typed });
    ui.insertAtCaret(field, '🎉');
    expect(typed.mock.calls).toEqual([['insertText', false, '🎉']]);
    expect(field.value).toBe('');
    Reflect.deleteProperty(document, 'execCommand');
    field.remove();
  });

  test('an element that is edited in place gets it from the browser only', () => {
    const field = document.createElement('div');
    field.contentEditable = 'true';
    document.body.append(field);
    ui.insertAtCaret(field, '🎉');
    expect(field.textContent).toBe('');
    field.remove();
  });
});
