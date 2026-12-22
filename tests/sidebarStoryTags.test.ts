/** `storyTags` of the sidebar tree: a component's and a group's tags as Storybook 11 has them. */
import { expect, test } from 'bun:test';

import { buildTree } from '../src/client/manager/sidebarTree';
import type { IndexEntry } from '../src/types';
import { entry } from './managerBoot';

test('docs pages and tests do not count, unless there is nothing else', () => {
  const entries: IndexEntry[] = [
    entry('Forms/Button', 'Primary', { tags: ['dev', 'new'] }),
    entry('Forms/Button', 'Docs', { tags: ['dev'], type: 'docs' }),
    entry('Forms/Input', 'Basic', { tags: ['dev', 'beta'] }),
    entry('Forms/Input', 'Typed', {
      tags: ['dev'],
      subtype: 'test',
      parent: 'forms/input--basic',
    }),
    entry('Guide', 'Docs', { tags: ['dev', 'beta'], type: 'docs' }),
  ];
  const [forms, guide] = buildTree({
    v: 5,
    entries: Object.fromEntries(entries.map((e) => [e.id, e])),
  });
  const [button, input] = forms?.children ?? [];
  expect([button?.tags, button?.storyTags]).toEqual([['dev'], ['dev', 'new']]);
  expect([input?.tags, input?.storyTags]).toEqual([['dev'], ['dev', 'beta']]);
  expect(forms?.storyTags).toEqual(['dev']);
  expect(guide?.storyTags).toEqual(['dev', 'beta']);
});
