/** The filter box over the sidebar: components by their names, and nothing else. */
import { beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../support/dom';
import { $, $$, bootManager, entry, key, managerConfigScript } from '../../support/managerBoot';
import { leafIds } from '../../support/sidebar';

setupDom(managerConfigScript());

beforeAll(async () => {
  await bootManager({
    url: '/?path=/story/card--basic',
    entries: [
      entry('Button', 'Docs', { type: 'docs', tags: ['dev', 'autodocs'] }),
      entry('Button', 'Primary'),
      entry('Button', 'Danger'),
      entry('Card', 'Basic'),
    ],
  });
});

describe('the filter of the sidebar', () => {
  const filter = async (text: string): Promise<void> => {
    const el = $('.soroe-search') as HTMLInputElement;
    el.value = text;
    el.dispatchEvent(new Event('input'));
    await flush(90); // the box waits 60 ms for more typing
  };
  const leaves = (): (string | undefined)[] => leafIds();

  test('it leaves whole components, by their names only', async () => {
    await filter('butt');
    expect(leaves()).toEqual(['button--docs', 'button--primary', 'button--danger']);
    // The name of a story, and a text
    await filter('primary');
    expect(leaves()).toEqual([]);
    expect($('.soroe-live').textContent).toBe('No component has this name.');
  });

  test('where nothing fits, it hands the words to the search', async () => {
    await filter('primary');
    $$('.soroe-sidebar-body button')
      .find((el) => el.textContent === 'Search everything')
      ?.click();
    await flush();
    const box = $('#soroe-search input') as HTMLInputElement;
    expect(box.value).toBe('primary');
    expect($('#soroe-search [role="option"]').textContent).toBe('PrimaryStory · Button');
    key('Escape', {}, box);
    await filter('');
    expect(leaves()).not.toEqual([]);
  });
});
