/** What the manager opens when the URL names no story: the first entry, a docs page included. */
import { expect, test } from 'bun:test';

import { setupDom } from '../../dom';
import { bootManager, entry, managerConfigScript, path } from '../../managerBoot';

setupDom(managerConfigScript());

test('a bare URL opens the first entry, as Storybook does', async () => {
  await bootManager({
    url: 'http://localhost:6006/',
    entries: [entry('Welcome', 'Docs', { type: 'docs' }), entry('Button', 'Primary')],
  });
  expect(path()).toBe('/docs/welcome--docs');
});
