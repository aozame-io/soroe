/** `storyTags` of the sidebar tree: a component's and a group's tags as Storybook 11 has them. */
import { expect, test } from 'bun:test';

import type { IndexEntry } from '../../../src/shared/types';
import { buildTree } from '../../../src/ui/manager/sidebar/sidebarTree';
import { entry } from '../../support/managerBoot';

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
    entry('Guide', 'Notes', { tags: ['dev', 'beta', 'draft'], type: 'docs' }),
  ];
  const [guide, forms] = buildTree({
    v: 5,
    entries: Object.fromEntries(entries.map((e) => [e.id, e])),
  });
  const [button, input] = forms?.children ?? [];
  expect([button?.tags, button?.storyTags]).toEqual([['dev'], ['dev', 'new']]);
  expect([input?.tags, input?.storyTags]).toEqual([['dev'], ['dev', 'beta']]);
  expect(forms?.storyTags).toEqual(['dev']);
  expect(guide?.storyTags).toEqual(['dev', 'beta']);
});

test('a component with only a docs page, or only a story of its own name, is that page or story (Storybook)', () => {
  const entries: IndexEntry[] = [
    entry('Intro', 'Docs', { type: 'docs' }),
    entry('Parts/Date Picker', 'DatePicker'),
    entry('Parts/Solo', 'Other'),
    entry('Parts/Both', 'Docs', { type: 'docs' }),
    entry('Parts/Both', 'Both'),
  ];
  const [intro, parts] = buildTree({
    v: 5,
    entries: Object.fromEntries(entries.map((e) => [e.id, e])),
  });
  expect([intro?.kind, intro?.label, intro?.id, intro?.parent]).toEqual([
    'docs',
    'Intro',
    'intro--docs',
    undefined,
  ]);
  // Spaces and hyphens don't count when the names are compared; the row takes the component's name
  expect(parts?.children.map((c) => [c.kind, c.label, c.parent, c.children.length])).toEqual([
    ['story', 'Date Picker', 'Parts', 0],
    ['component', 'Solo', 'Parts', 1],
    ['component', 'Both', 'Parts', 2],
  ]);
});
