/** What the tests of the lists to choose from share. `setupDom()` comes first. */
import { flush } from './dom';

/** The popovers that are open. happy-dom has none: this is what the components use of them. */
export const open = new Set<Element>();
export function standInForPopovers(): void {
  open.clear();
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) {
      open.add(this);
    },
    hidePopover(this: HTMLElement) {
      open.delete(this);
    },
  });
}

export const ITEMS = [
  { id: 'ja', title: 'Japan', keywords: '日本 ニッポン', group: 'Asia' },
  { id: 'in', title: 'India', group: 'Asia', disabled: true },
  { id: 'it', title: 'Italy', description: 'Rome', group: 'Europe' },
  { id: 'fr', title: 'France', group: 'Europe', icon: 'globe' as const },
];
export const FIELD = {
  items: ITEMS,
  countText: (n: number) => `${String(n)} found`,
  openLabel: 'Open',
};

export const get = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`no ${selector}`);
  return el;
};
export const input = (): HTMLInputElement => get('input[role="combobox"]') as HTMLInputElement;
export const press = async (el: Element, ...keys: string[]): Promise<void> => {
  // oxlint-disable-next-line no-restricted-syntax -- キーは順に押す
  for (const key of keys) {
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await flush(60);
  }
};
export const type = async (text: string): Promise<void> => {
  input().value = text;
  input().dispatchEvent(new Event('input', { bubbles: true }));
  await flush(60);
};
export const titles = (): (string | null)[] =>
  [...document.querySelectorAll('[role="option"]')].map((el) => el.textContent);
export const activeText = (el: Element): string | undefined | null =>
  document.querySelector(`[id='${el.getAttribute('aria-activedescendant') ?? ''}']`)?.textContent;
