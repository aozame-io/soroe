/** What the tests of the lists to choose from share. `setupDom()` comes first. */
import { flush } from './dom';

export const ITEMS = [
  { id: 'ja', title: 'Japan', keywords: '日本 ニッポン', group: 'Asia' },
  { id: 'in', title: 'India', group: 'Asia', disabled: true },
  { id: 'it', title: 'Italy', description: 'Rome', group: 'Europe' },
  { id: 'fr', title: 'France', group: 'Europe', icon: 'globe' as const },
];

export const get = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`no ${selector}`);
  return el;
};
export const press = async (el: Element, ...keys: string[]): Promise<void> => {
  // oxlint-disable-next-line no-restricted-syntax -- キーは順に押す
  for (const key of keys) {
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await flush(60);
  }
};
