/** What a click in the sidebar redraws: rows stay in place, and the keyboard focus stays on its row. */
import { beforeAll, beforeEach, describe, expect, test } from 'bun:test';

import type { API } from '../../../src/ui/manager/apiTypes';
import { setConfig } from '../../../src/ui/manager/registry';
import { flush, setupDom } from '../../support/dom';
import { $, $$, bootManager, entry, managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript({ dev: false }));

const TEST = 'forms-button--primary:works';
let api: API;

beforeAll(async () => {
  ({ api } = await bootManager({
    url: '/?path=/story/card--basic',
    entries: [
      entry('Forms/Button', 'Primary', { id: 'forms-button--primary' }),
      entry('Forms/Button', 'works', {
        id: TEST,
        subtype: 'test',
        parent: 'forms-button--primary',
      }),
      entry('Forms/Button', 'Secondary', { id: 'forms-button--secondary' }),
      entry('Forms/Input/Text', 'Basic', { id: 'forms-input-text--basic' }),
      entry('Card', 'Basic', { id: 'card--basic' }),
    ],
  }));
});

const node = (label: string): HTMLElement => {
  const found = $$('.soroe-sidebar-body .soroe-node').find((n) => n.textContent === label);
  if (found === undefined) throw new Error(`no row ${label}`);
  return found;
};
const leaf = (id: string): HTMLElement => $(`.soroe-leaf[data-id="${id}"]`);
const isOpen = (el: HTMLElement): string | null | undefined =>
  el.closest('li')?.getAttribute('aria-expanded');
const selected = (): (string | undefined)[] =>
  $$('.soroe-sidebar-body .is-selected').map((el) => el.dataset['id']);
const search = async (text: string): Promise<void> => {
  const box = $('.soroe-search') as HTMLInputElement;
  box.value = text;
  box.dispatchEvent(new Event('input'));
  await Bun.sleep(80); // the box waits 60 ms for more typing
};
/** Presses a focused button or link, as Enter does. */
const press = async (el: HTMLElement): Promise<void> => {
  el.focus();
  el.click();
  await flush();
};
const open = async (label: string): Promise<void> => {
  if (isOpen(node(label)) === 'false') await press(node(label));
};

describe('sidebar', () => {
  beforeEach(async () => {
    await open('Forms');
    await open('Button');
  });

  test('opening and closing a branch keeps the focus and the other rows', async () => {
    const [button, input, primary] = [node('Button'), node('Input'), leaf('forms-button--primary')];
    await press(input);
    expect(isOpen(input)).toBe('true');
    expect(document.activeElement).toBe(input);
    expect(node('Text').isConnected).toBe(true);
    expect(leaf('forms-button--primary')).toBe(primary);

    await press(button);
    expect(isOpen(button)).toBe('false');
    expect(button.querySelector('.soroe-chevron')?.classList.contains('is-open')).toBe(false);
    expect(document.activeElement).toBe(button);
    expect(primary.isConnected).toBe(false);
    await press(button);
    expect(leaf('forms-button--primary').isConnected).toBe(true);
  });

  test('a section header keeps the focus too, and its rows come back as they were', async () => {
    const forms = node('Forms');
    await press(forms);
    expect(isOpen(forms)).toBe('false');
    expect($$('.soroe-leaf').map((el) => el.dataset['id'])).not.toContain('forms-button--primary');
    await press(forms);
    expect(document.activeElement).toBe(forms);
    expect(isOpen(node('Button'))).toBe('true');
  });

  test('selecting a story moves only the selection', async () => {
    const [one, two] = [leaf('forms-button--primary'), leaf('forms-button--secondary')];
    await press(one);
    expect(selected()).toEqual(['forms-button--primary']);
    await press(two);
    expect(selected()).toEqual(['forms-button--secondary']);
    expect(document.activeElement).toBe(two);
    expect(leaf('forms-button--primary')).toBe(one);
    expect(one.closest('li')?.getAttribute('aria-selected')).toBe('false');
    expect(two.closest('li')?.getAttribute('aria-selected')).toBe('true');
  });

  test('selecting a story in closed branches opens them', async () => {
    api.selectStory('forms-input-text--basic');
    await flush();
    expect(isOpen(node('Input'))).toBe('true');
    expect(isOpen(node('Text'))).toBe('true');
    expect(selected()).toEqual(['forms-input-text--basic']);
  });

  test("a story's tests: the toggle keeps the focus, a selected test keeps them open", async () => {
    const story = leaf('forms-button--primary');
    const toggle = $('.soroe-test-toggle');
    expect(toggle.getAttribute('aria-label')).toBe('Expand tests');
    await press(toggle);
    expect(toggle.getAttribute('aria-label')).toBe('Collapse tests');
    expect(document.activeElement).toBe(toggle);
    await press(leaf(TEST));
    await press(toggle);
    expect(selected()).toEqual([TEST]);
    await press(leaf('forms-button--secondary'));
    expect($$(`[data-id="${TEST}"]`)).toEqual([]);
    expect(leaf('forms-button--primary')).toBe(story);
  });

  test('what the filter leaves stays in place when one is selected', async () => {
    await search('input text');
    const text = leaf('forms-input-text--basic');
    await press(text);
    expect(leaf('forms-input-text--basic')).toBe(text);
    expect(document.activeElement).toBe(text);
    expect(selected()).toEqual(['forms-input-text--basic']);
    await search('');
    expect(node('Button').isConnected).toBe(true);
  });

  test('a new status shows in its row, which keeps the focus', async () => {
    const { experimental_getStatusStore: storeOf } =
      await import('../../../src/ui/manager/statusApi');
    const story = leaf('forms-button--secondary');
    const status = { typeId: 'acme/lint', title: 'Lint', description: '' };
    story.focus();
    storeOf('acme/lint').set([
      { ...status, storyId: 'forms-button--secondary', value: 'status-value:error' },
    ]);
    await flush();
    expect(leaf('forms-button--secondary')).toBe(story);
    expect(leaf('forms-button--secondary').querySelector('[data-status="error"]')).not.toBeNull();
    expect(document.activeElement).toBe(leaf('forms-button--secondary'));
    $('.soroe-test-toggle').focus();
    storeOf('acme/lint').unset();
    await flush();
    expect(document.activeElement).toBe($('.soroe-test-toggle'));
  });

  test('labels that depend on the globals follow them, on a row that stays where it is', async () => {
    let globals = (): Record<string, unknown> => ({});
    const label = ({ name }: { name: string }) =>
      name === 'Basic' && globals()['locale'] === 'ja' ? '基本' : undefined;
    setConfig({ sidebar: { renderLabel: label } });
    globals = () => api.getGlobals();
    await flush();
    const row = leaf('card--basic');
    expect(row.textContent).toBe('Basic');
    api.updateGlobals({ locale: 'ja' });
    await flush();
    expect(leaf('card--basic')).toBe(row);
    expect(row.textContent).toBe('基本');
    api.updateGlobals({ locale: 'en' });
    await flush();
    expect(row.textContent).toBe('Basic');
    setConfig({ sidebar: {} });
  });
});
